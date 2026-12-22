package in.aeronexus;

import com.fasterxml.jackson.databind.*;
import com.fasterxml.jackson.databind.node.*;
import java.time.*;
import java.util.*;

final class Schedule {
  static final ObjectMapper json = new ObjectMapper();
  static final List<String> codes =
      List.of("BLR", "CCU", "DEL", "BOM", "DXB", "SIN", "HYD", "GOI", "MAA", "BKK");
  static final List<String> times = List.of("06:20", "11:45", "18:10");

  static void require(boolean ok) {
    if (!ok) throw new IllegalArgumentException();
  }

  static ObjectNode parse(String s) {
    try {
      return (ObjectNode) json.readTree(s);
    } catch (Exception e) {
      throw new IllegalArgumentException();
    }
  }

  static String seed() {
    var s = json.createObjectNode();
    var fleet = s.putArray("fleet");
    for (int i = 1; i <= 5; i++)
      fleet
          .addObject()
          .put("id", "AX-0" + i)
          .put("model", i % 2 == 1 ? "A320" : "B737")
          .put("work", i == 3 ? "Cabin lights" : i == 5 ? "Seat repairs" : "");
    var flights = s.putArray("flights");
    for (int i = 0; i < 3; i++)
      flights
          .addObject()
          .put("id", "AN " + (901 + i))
          .put("from", "BLR")
          .put("to", codes.get(i + 1))
          .put("date", LocalDate.now(ZoneId.of("Asia/Kolkata")).plusDays(1).toString())
          .put("time", List.of("08:30", "10:15", "15:00").get(i))
          .put("minutes", 150)
          .put("gate", List.of("A1", "A2", "B1").get(i))
          .put("crew", List.of("Orion", "Atlas", "Vega").get(i))
          .put("plane", "AX-0" + List.of(1, 2, 4).get(i))
          .put("status", "Scheduled")
          .put("price", 4900 + 300 * i);
    s.putArray("log").add("Workspace initialized");
    return s.toString();
  }

  static String text(JsonNode j, String k) {
    return j.path(k).asText("");
  }

  static long departure(JsonNode f) {
    String offset = switch(text(f,"from")){
      case "DXB" -> "+04:00";
      case "BKK" -> "+07:00";
      case "SIN" -> "+08:00";
      default -> "+05:30";
    };
    try { return OffsetDateTime.parse(text(f,"date")+"T"+text(f,"time")+offset).toEpochSecond()/60; }
    catch(DateTimeException e){throw new IllegalArgumentException();}
  }

  static void validate(ObjectNode s) {
    require(s.path("fleet").isArray() && s.path("flights").isArray() && s.path("log").isArray());
    require(!s.toString().matches("(?s).*[<>&].*"));
    Set<String> available=new HashSet<>(), aircraft=new HashSet<>(), ids=new HashSet<>();
    List<JsonNode> occupied=new ArrayList<>();
    for(var a:s.path("fleet")){
     String id=text(a,"id");
     require(id.matches("AX-[0-9]{2,5}") && aircraft.add(id));
     if(text(a,"work").isEmpty())available.add(id);
    }
    for(var f:s.path("flights")){
      require(ids.add(text(f,"id"))&&!text(f,"from").equals(text(f,"to")));
      int duration=f.path("minutes").asInt();
      require(duration>=30&&duration<=900);
      long begin=departure(f);
      if(!text(f,"status").equals("Arrived")){
        require(available.contains(text(f,"plane")));
        for(var other:occupied){
          long prior=departure(other);
          if(text(f,"from").equals(text(other,"from")) && text(f,"gate").equals(text(other,"gate")))require(Math.abs(begin-prior)>=60);
          if(text(f,"plane").equals(text(other,"plane"))||text(f,"crew").equals(text(other,"crew")))
            require(begin>=prior+other.path("minutes").asInt()+45 || prior>=begin+duration+45);
        }
        occupied.add(f);
      }
      require(
          text(f, "id").matches("AN [0-9]{3,6}")
              && codes.contains(text(f, "from"))
              && codes.contains(text(f, "to")));
      require(
          text(f, "gate").matches("[AB][12]") && text(f, "crew").matches("Orion|Atlas|Vega|Nova"));
      require(
          text(f, "status").matches("Scheduled|Boarding|Departed|Arrived")
              && text(f, "time").matches("[0-2]\\d:[0-5]\\d"));
      require(f.path("price").asInt() >= 100 && f.path("price").asInt() <= 999999);
      require(
          text(f, "plane").matches("AX-[0-9]{2,5}")
              && text(f, "date").matches("[0-9]{4}-[0-9]{2}-[0-9]{2}"));
    }
  }

  static ObjectNode flight(JsonNode state, String id, String from, String to, String date) {
    int a = codes.indexOf(from), b = codes.indexOf(to);
    require(a >= 0 && b >= 0 && a != b && id.matches("AN [0-9]{3,6}"));
    LocalDate day = LocalDate.parse(date);
    int i = Integer.parseInt(id.substring(3)) - 100 - a * 30 - b * 3;
    if (i >= 0 && i < 3) {
      int base =
          Set.of("DXB", "SIN", "BKK").stream().anyMatch(c -> c.equals(from) || c.equals(to))
              ? 13400
              : 4250;
      return json.createObjectNode()
          .put("id", "AN " + (100 + a * 30 + b * 3 + i))
          .put("from", from)
          .put("to", to)
          .put("date", date)
          .put("time", times.get(i))
          .put("price", base + 650 * i + (day.getDayOfWeek().getValue() % 7) * 100);
    }
    for (var f : state.path("flights"))
      if (text(f, "id").equals(id)
          && text(f, "date").equals(date)
          && text(f, "from").equals(from)
          && text(f, "to").equals(to)
          && text(f, "status").equals("Scheduled")) return (ObjectNode) f.deepCopy();
    throw new IllegalArgumentException();
  }
}
