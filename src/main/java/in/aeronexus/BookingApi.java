package in.aeronexus;

import static in.aeronexus.Schedule.*;

import com.fasterxml.jackson.databind.node.*;
import java.time.*;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class BookingApi {
  private final JdbcTemplate db;

  public BookingApi(JdbcTemplate db) {
    this.db = db;
  }

  static final long SOLD = Long.MAX_VALUE;
  static final String MINE =
      "select b.cancelled,b.paid_wallet,t.details from tickets t join bookings b on b.pnr=t.pnr"
          + " where b.login=? order by b.created_at desc,t.seq";

  static String uuid() {
    return UUID.randomUUID().toString();
  }

  static void check(boolean ok, String message) {
    if (!ok) throw new ResponseStatusException(HttpStatus.CONFLICT, message);
  }

  // Serialize short demo writes. Seat primary key also enforces uniqueness in both databases.
  ObjectNode lock() {
    var state =
        parse(
            db.queryForObject(
                "select payload from operations where id=1 for update", String.class));
    db.update("delete from seats where expires<=?", System.currentTimeMillis());
    return state;
  }

  long credit(String user) {
    return db.queryForObject(
        "select coalesce(sum((case when cancelled then amount else 0 end)-(case when paid_wallet"
            + " then amount else 0 end)),0) from bookings where login=?",
        Long.class,
        user);
  }

  @GetMapping("/state")
  @Transactional(readOnly = true)
  public Map<String, Object> state(Authentication a) {
    var user = a.getName();
    boolean admin =
        a.getAuthorities().stream().anyMatch(x -> x.getAuthority().equals("ROLE_ADMIN"));
    var ops = db.queryForMap("select revision,payload from operations where id=1");
    var trips =
        db.query(
            MINE,
            (r, i) ->
                parse(r.getString(3))
                    .put("cancelled", r.getBoolean(1))
                    .put("wallet", r.getBoolean(2)),
            user);
    var seats =
        db.query(
            "select service,departure,seat,expires,login from seats where expires>?",
            (r, i) ->
                Map.of(
                    "id",
                    r.getString(1),
                    "date",
                    r.getString(2),
                    "seat",
                    r.getString(3),
                    "sold",
                    r.getLong(4) == SOLD,
                    "mine",
                    user.equals(r.getString(5))),
            System.currentTimeMillis());
    var sales =
        admin
            ? db.query(
                "select details from tickets t join bookings b on t.pnr=b.pnr where"
                    + " b.cancelled=false",
                (r, i) -> {
                  var t = parse(r.getString(1));
                  t.remove(List.of("passenger", "pnr"));
                  return t;
                })
            : List.of();
    var visible = parse((String) ops.get("payload"));
    if (!admin) visible.retain("flights", "desks");
    return Map.of(
        "user",
        user,
        "admin",
        admin,
        "ops",
        visible,
        "revision",
        ops.get("revision"),
        "trips",
        trips,
        "seats",
        seats,
        "sales",
        sales);
  }

  record Change(int revision, ObjectNode ops) {}

  @PutMapping("/admin/operations")
  @Transactional
  public void operations(@RequestBody Change change) {
    var previous = lock();
    check(
        db.queryForObject("select revision from operations where id=1", Integer.class)
            == change.revision(),
        "Stale revision");
    validate(change.ops());
    var ids = new HashSet<String>();
    change.ops().path("flights").forEach(f -> ids.add(text(f,"id")));
    for (var old : previous.path("flights")) {
      if (!ids.contains(text(old,"id"))) {
        check("Scheduled".equals(text(old,"status")) &&
          db.queryForObject("select count(*) from seats where service=? and expires>?", Integer.class,
            text(old,"id"),System.currentTimeMillis())==0, "Flight has active passengers or holds");
      }
    }
    for (var f : change.ops().path("flights")) {
      for (var old : previous.path("flights")) {
        if (!text(old,"id").equals(text(f,"id"))) continue;
        var changes = new ArrayList<String>();
        for (String key : List.of("time","gate","status")) {
          if (!text(old,key).equals(text(f,key)))
            changes.add(key + " " + text(old,key) + " → " + text(f,key));
        }
        if (changes.isEmpty()) continue;
        var affected = db.queryForList(
            "select distinct login,token from seats where service=? and departure=? and expires=?",
            text(f,"id"),text(f,"date"),SOLD);
        for (var party : affected) {
          db.update("insert into journey_updates values(?,?,?,?,?,?,null)",
            uuid(),party.get("login"),party.get("token"),text(f,"id"),
            text(f,"from")+" → "+text(f,"to")+" · "+String.join(" · ",changes),
            System.currentTimeMillis());
        }
      }
    }
    db.update(
        "insert into revisions values(?,?,?)",
        change.revision(),
        System.currentTimeMillis(),
        previous.toString());
    check(
        db.update(
                "update operations set payload=?,revision=revision+1 where id=1 and revision=?",
                change.ops().toString(),
                change.revision())
            == 1,
        "Schedule changed. Refresh and retry.");
  }

  @GetMapping("/admin/history")
  public List<Map<String, Object>> history() {
    return db.query(
        "select revision,saved_at,snapshot from revisions order by revision desc limit 40",
        (r, i) ->
            Map.<String, Object>of(
                "revision", r.getInt(1), "until", r.getLong(2), "ops", parse(r.getString(3))));
  }

  record Pick(
      String id, String from, String to, String date, String seat, String cabin, int price) {}

  record Request(List<Pick> items) {}

  record Payment(String token, List<String> names, int extra, boolean wallet) {}

  record Action(String id, String seat, String target) {}

  void reserve(String user, String token, ObjectNode flight, String seat, int fare, long expiry) {
    db.update(
        "insert into seats(service,departure,seat,login,token,fare,expires) values(?,?,?,?,?,?,?)",
        text(flight, "id"),
        text(flight, "date"),
        seat,
        user,
        token,
        fare,
        expiry);
  }

  @PostMapping("/holds")
  @Transactional
  public Map<String, Object> hold(Authentication a, @RequestBody Request req) {
    var s = lock();
    String user = a.getName(), token = uuid();
    require(req.items() != null && !req.items().isEmpty() && req.items().size() <= 8);
    long expiry = System.currentTimeMillis() + 600000;
    db.update("delete from seats where login=? and expires<?", user, SOLD);
    var picks = json.createArrayNode();
    for (Pick p : req.items()) {
      var f = flight(s, p.id(), p.from(), p.to(), p.date());
      require(
          text(f, "id").equals(p.id())
              && p.date().matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")
              && !LocalDate.parse(p.date()).isBefore(LocalDate.now(ZoneId.of("Asia/Kolkata"))));
      boolean business = "Business".equals(p.cabin());
      require(
          (business || "Economy".equals(p.cabin()))
              && p.seat().matches(business ? "1[1-4][A-F]" : "([1-9]|10)[A-F]")
              && !Set.of("2B", "4F", "6A", "7C").contains(p.seat()));
      int sold =
          db.queryForObject(
              "select count(*) from seats where service=? and departure=? and expires=?",
              Integer.class,
              p.id(),
              p.date(),
              SOLD);
      int fare =
          (int) Math.round(f.path("price").asInt() * (100 + Math.min(30, 2 * sold)) / 100.0)
              * (business ? 2 : 1);
      check(fare == p.price(), "Fare changed. Search again.");
      reserve(user, token, f, p.seat(), fare, expiry);
      picks.add(f.put("cabin", p.cabin()).put("seat", p.seat()).put("price", fare));
    }
    db.update("delete from quotes where login=? or expires<=?", user, System.currentTimeMillis());
    db.update("insert into quotes values(?,?,?,?)", token, user, picks.toString(), expiry);
    return Map.of("token", token, "expires", expiry);
  }

  @DeleteMapping("/holds/{token}")
  @Transactional
  public void release(Authentication a, @PathVariable String token) {
    lock();
    db.update(
        "delete from seats where token=? and login=? and expires<?", token, a.getName(), SOLD);
    db.update("delete from quotes where token=? and login=?", token, a.getName());
  }

  @PostMapping("/bookings")
  @Transactional
  public Map<String, String> book(Authentication a, @RequestBody Payment payment) throws Exception {
    var s = lock();
    String user = a.getName(), token = payment.token();
    var prior =
        db.queryForList(
            "select pnr from bookings where request_id=? and login=?", String.class, token, user);
    if (!prior.isEmpty()) return Map.of("pnr", prior.getFirst());
    var quotes =
        db.queryForList(
            "select items from quotes where token=? and login=? and expires>?",
            String.class,
            token,
            user,
            System.currentTimeMillis());
    check(!quotes.isEmpty(), "Hold expired or replaced. Select seats again.");
    var items = (ArrayNode) json.readTree(quotes.getFirst());
    require(payment.names().size() == items.size());
    var extra =
        Map.of(0, "None", 350, "Meal", 900, "Bag", 1250, "Meal and bag").get(payment.extra());
    require(extra != null);
    var pnr = uuid().substring(0, 12).replace("-", "").toUpperCase(Locale.ROOT);
    int amount = 0;
    for (int i = 0; i < items.size(); i++) {
      var t = (ObjectNode) items.get(i);
      var live = flight(s, text(t, "id"), text(t, "from"), text(t, "to"), text(t, "date"));
      check(text(live, "time").equals(text(t, "time")), "Departure changed. Search again.");
      var name = payment.names().get(i).strip();
      require(!name.isBlank() && name.length() <= 55);
      int price = t.get("price").asInt() + payment.extra();
      amount += price;
      t.put("price", price).put("passenger", name).put("extra", extra).put("pnr", pnr);
    }
    check(!payment.wallet() || credit(user) >= amount, "Insufficient credit.");
    check(
        db.update(
                "update seats set expires=?,token=? where token=? and login=? and expires>?",
                SOLD,
                pnr,
                token,
                user,
                System.currentTimeMillis())
            == items.size(),
        "Hold expired.");
    db.update(
        "insert into bookings values(?,?,?,?,?,?,?)",
        pnr,
        user,
        token,
        System.currentTimeMillis(),
        false,
        payment.wallet(),
        amount);
    for (int i = 0; i < items.size(); i++)
      db.update("insert into tickets values(?,?,?)", pnr, i, items.get(i).toString());
    db.update("delete from quotes where token=?", token);
    return Map.of("pnr", pnr);
  }

  @PostMapping("/bookings/{pnr}/cancel")
  @Transactional
  public void cancel(Authentication a, @PathVariable String pnr) {
    lock();
    check(
        db.update(
                "update bookings set cancelled=true where pnr=? and login=? and cancelled=false",
                pnr,
                a.getName())
            == 1,
        "Booking unavailable.");
    db.update("delete from seats where token=? and login=?", pnr, a.getName());
  }

  record ServiceRequest(String id, String seat, String operation, String nextSeat) {}

  @PostMapping("/bookings/{pnr}/service")
  @Transactional
  public Map<String, String> service(
      Authentication a, @PathVariable String pnr, @RequestBody ServiceRequest request) {
    var ops = lock();
    String user = a.getName();
    var rows =
        db.queryForList(
            "select details from tickets t join bookings b on b.pnr=t.pnr where t.pnr=? and"
                + " b.login=? and b.cancelled=false order by t.seq",
            String.class,
            pnr,
            user);
    for (int i = 0; i < rows.size(); i++) {
      var t = parse(rows.get(i));
      if (!text(t, "id").equals(request.id()) || !text(t, "seat").equals(request.seat())) continue;
      String seat = request.seat(), date = text(t, "date");
      if ("move".equals(request.operation())) {
        String next = request.nextSeat();
        require(next != null && !seat.equals(next) &&
          next.matches("Business".equals(text(t,"cabin")) ? "1[1-4][A-F]" : "([1-9]|10)[A-F]")
          && !Set.of("2B","4F","6A","7C").contains(next));
        check(!t.path("checked").asBoolean() && !LocalDate.parse(date).isBefore(
              LocalDate.now(ZoneId.of("Asia/Kolkata"))), "Seat change unavailable");
        flight(ops, request.id(), text(t,"from"), text(t,"to"), date);
        check(db.update("update seats set seat=? where token=? and login=? and service=? and departure=? and seat=? and expires=?",
          next,pnr,user,request.id(),date,seat,SOLD)==1,"Seat no longer available");
        t.put("seat",next);
      } else if ("upgrade".equals(request.operation())) {
        check(
            !t.path("checked").asBoolean() && text(t, "cabin").equals("Economy"),
            "Upgrade unavailable");
        var f = flight(ops, request.id(), text(t, "from"), text(t, "to"), date);
        var busy =
            db.queryForList(
                "select seat from seats where departure=? and service=?",
                String.class,
                date,
                request.id());
        String next = null;
        outer:
        for (int row = 11; row <= 14; row++)
          for (char col = 'A'; col <= 'F'; col++) {
            String candidate = "" + row + col;
            if (!busy.contains(candidate)) {
              next = candidate;
              break outer;
            }
          }
        check(next != null, "No upgrade seats");
        reserve(user, pnr, f, next, t.path("price").asInt(), SOLD);
        check(
            db.update(
                    "delete from seats where service=? and departure=? and seat=? and token=?",
                    request.id(),
                    date,
                    seat,
                    pnr)
                == 1,
            "Seat changed");
        t.put("seat", next).put("cabin", "Business").put("upgraded", true);
      } else {
        require(
            "bag".equals(request.operation())
                && t.path("checked").asBoolean()
                && text(t, "extra").toLowerCase(Locale.ROOT).contains("bag"));
        var scans = t.withArray("scans");
        check(scans.size() < 5, "Already collected");
        scans.add(System.currentTimeMillis());
      }
      db.update("update tickets set details=? where pnr=? and seq=?", t.toString(), pnr, i);
      return Map.of("seat", text(t, "seat"));
    }
    throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  }

  @PostMapping("/bookings/{pnr}/change")
  @Transactional
  public void change(Authentication a, @PathVariable String pnr, @RequestBody Action action) {
    var state = lock();
    var rows =
        db.queryForList(
            "select details from tickets t join bookings b on b.pnr=t.pnr where t.pnr=? and"
                + " b.login=? and b.cancelled=false order by t.seq",
            String.class,
            pnr,
            a.getName());
    boolean found = false;
    for (int i = 0; i < rows.size(); i++) {
      var t = parse(rows.get(i));
      if (!text(t, "id").equals(action.id())) continue;
      if (action.target() == null) {
        if (!text(t, "seat").equals(action.seat())) continue;
        t.put("checked", true);
      } else {
        String from = text(t, "from"),
            to = text(t, "to"),
            date = text(t, "date"),
            seat = text(t, "seat");
        var src = flight(state, action.id(), from, to, date);
        var dst = flight(state, action.target(), from, to, date);
        require(
            src.path("delay").asInt() > 0
                && text(dst, "time").compareTo(text(src, "time")) > 0
                && dst.path("delay").asInt() == 0);
        reserve(a.getName(), pnr, dst, seat, t.path("price").asInt(), SOLD);
        db.update(
            "delete from seats where token=? and service=? and seat=? and login=?",
            pnr,
            action.id(),
            seat,
            a.getName());
        t.remove("scans");
        t.remove(List.of("plane", "gate", "delay", "status", "crew", "minutes"));
        dst.remove("price");
        t.setAll(dst);
        t.put("checked", false);
      }
      db.update("update tickets set details=? where pnr=? and seq=?", t.toString(), pnr, i);
      found = true;
    }
    check(found, "Ticket unavailable.");
  }
}
