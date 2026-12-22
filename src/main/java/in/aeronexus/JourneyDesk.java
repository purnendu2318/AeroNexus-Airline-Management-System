package in.aeronexus;

import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class JourneyDesk {
  private final JdbcTemplate db;
  public JourneyDesk(JdbcTemplate db) { this.db = db; }

  @GetMapping("/departures")
  public Map<String,Object> departures() {
    var ops = Schedule.parse(db.queryForObject("select payload from operations where id=1",String.class));
    var publicFlights = Schedule.json.createArrayNode();
    for (var f : ops.path("flights")) {
      var row = publicFlights.addObject();
      for (var k : List.of("id","from","to","date","time","status","price","minutes","gate"))
        row.set(k, f.get(k));
    }
    var demand = db.query("select service,departure,count(*) from seats where expires=? group by service,departure",
      (r,i)->Map.of("id",r.getString(1),"date",r.getString(2),"count",r.getInt(3)), Long.MAX_VALUE);
    return Map.of("flights",publicFlights,"demand",demand);
  }

  static String field(Map<String,String> body,String name,int max) {
    String v = Objects.toString(body.get(name),"").strip();
    if(v.isEmpty() || v.length()>max) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    return v;
  }

  @GetMapping("/profile")
  public Map<String,String> profile(Authentication user) {
    return db.query("select nickname,airport from traveller_profiles where login=?",
      (r,i)->Map.of("nickname",r.getString(1),"airport",r.getString(2)),user.getName())
      .stream().findFirst().orElse(Map.of("nickname",user.getName(),"airport","BLR"));
  }

  @PutMapping("/profile")
  @Transactional
  public void profile(Authentication user,@RequestBody Map<String,String> body) {
    var airport=field(body,"airport",3);
    if(!Schedule.codes.contains(airport)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
    var name=field(body,"nickname",48);
    db.update("delete from traveller_profiles where login=?",user.getName());
    db.update("insert into traveller_profiles values(?,?,?)",user.getName(),name,airport);
  }

  @PostMapping("/help")
  public void open(Authentication user,@RequestBody Map<String,String> body) {
    db.update("insert into help_requests values(?,?,?,?,?,?)",UUID.randomUUID().toString(),user.getName(),
      field(body,"subject",64),field(body,"question",600),"",System.currentTimeMillis());
  }

  @GetMapping("/help")
  public List<?> messages(Authentication user) {
    boolean admin=user.getAuthorities().stream().anyMatch(a->a.getAuthority().equals("ROLE_ADMIN"));
    return db.query("select id,login,subject,question,response,created_at from help_requests where login=? or ?=1 order by created_at desc",
      (r,i)->Map.of("id",r.getString(1),"owner",r.getString(2),"subject",r.getString(3),
          "question",r.getString(4),"response",r.getString(5),"created",r.getLong(6)),user.getName(),admin?1:0);
  }

  @PutMapping("/admin/help/{id}")
  public void reply(@PathVariable String id,@RequestBody Map<String,String> body) {
    if(db.update("update help_requests set response=? where id=? and response=''",field(body,"response",600),id)!=1)
      throw new ResponseStatusException(HttpStatus.CONFLICT);
  }

  @GetMapping("/admin/reservations")
  public List<?> reservations() {
    return db.query("select b.pnr,b.login,b.cancelled,b.amount,b.created_at,count(*) from bookings b join tickets t on b.pnr=t.pnr group by b.pnr,b.login,b.cancelled,b.amount,b.created_at order by b.created_at desc",
       (r,i)->Map.of("ref",r.getString(1),"account",r.getString(2),"cancelled",r.getBoolean(3),
           "value",r.getLong(4),"created",r.getLong(5),"segments",r.getInt(6)));
  }

  @GetMapping("/updates")
  public List<?> updates(Authentication user) {
    return db.query("select event_id,pnr,service,summary,sent,confirmed from journey_updates where login=? order by sent desc",
      (r,i)->Map.of("id",r.getString(1),"pnr",r.getString(2),"flight",r.getString(3),
        "summary",r.getString(4),"sent",r.getLong(5),"confirmed",r.getLong(6)),user.getName());
  }

  @PutMapping("/updates/{eventId}")
  public void confirm(Authentication user,@PathVariable String eventId) {
    if (db.update("update journey_updates set confirmed=coalesce(confirmed,?) where event_id=? and login=?",
        System.currentTimeMillis(),eventId,user.getName())!=1)
      throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  }

  @GetMapping("/admin/impact")
  public List<?> impact() {
    return db.query("select u.pnr,u.service,u.summary,u.sent,u.confirmed from journey_updates u "+
      "join bookings b on u.pnr=b.pnr where b.cancelled=false and exists "+
      "(select 1 from seats s where s.token=u.pnr and s.service=u.service) order by u.sent desc",
      (r,i)->Map.of("pnr",r.getString(1),"flight",r.getString(2),"summary",r.getString(3),
        "sent",r.getLong(4),"confirmed",r.getLong(5)));
  }
}
