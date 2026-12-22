import secrets
suffix=secrets.token_hex(5)
import requests,datetime,concurrent.futures,threading,os
base='http://127.0.0.1:8080/api/'
def login(name,admin=False):
 s=requests.Session()
 def csrf():s.headers.update({'X-CSRF-TOKEN':s.get(base+'csrf').json()['token']})
 csrf()
 d=dict(username=name,password=os.getenv('AERO_ADMIN_PASSWORD') if admin else secrets.token_hex(12))
 if not admin:assert s.post(base+'register',json=d).ok
 assert s.post(base+'login',data=d).status_code==204
 csrf()
 return s
a,b=login('testa'+suffix),login('testb'+suffix)
assert a.put(base+'admin/operations',json={}).status_code==403
day=datetime.date.today()+datetime.timedelta(days=2)
item=dict(id='AN 103',date=str(day),seat='1A',cabin='Economy',price=4250+(day.weekday()+1)%7*100,to='CCU',**{'from':'BLR'})
bar=threading.Barrier(2)
def attempt(s):
 bar.wait()
 return s.post(base+'holds',json={'items':[item]})
with concurrent.futures.ThreadPoolExecutor(2) as pool:r=list(pool.map(attempt,[a,b]))
print('Race:',[x.status_code for x in r])
assert sorted(x.status_code for x in r)==[200,409]
if r[1].ok:a,b=b,a;r.reverse()
d=dict(token=r[0].json()['token'],names=['Test Person'],extra=0,wallet=False)
res=a.post(base+'bookings',json=d)
pnr=res.json()['pnr']
assert a.post(base+'bookings',json=d).json()['pnr']==pnr
assert b.get(base+'state').json()['trips']==[]
assert b.post(base+'bookings/'+pnr+'/cancel').status_code==409
assert a.post(base+'bookings/'+pnr+'/cancel').ok
assert b.post(base+'holds',json={'items':[item]}).ok
print('Isolation, cancellation and idempotency OK')
rejected=a.post(base+'holds',json={'items':[dict(item,seat='1B'),item]})
assert rejected.status_code==409
assert not any(t['seat']=='1B' and t['id']==item['id'] and t['date']==item['date'] for t in a.get(base+'state').json()['seats'])
assert a.post(base+'holds',json={'items':[dict(item,seat='1B',price=1)]}).status_code==409
print('Group rollback and fare validation OK')
assert a.get(base+'admin/reservations').status_code==403
assert requests.get(base+'state').status_code==401
public=requests.get(base+'departures').json()
assert set(public)=={'flights','demand'}
assert not any('crew' in f for f in public['flights'])
assert a.post(base+'help',json={'subject':'Test','question':'Where is my gate?'}).ok
case=a.get(base+'help').json()[0]
assert b.get(base+'help').json()==[]
assert b.put(base+'admin/help/'+case['id'],json={'response':'Test'}).status_code==403
assert 'staff' not in a.get(base+'state').json()['ops']
print('Public projection, support isolation and staff access checks passed')
assert a.get(base+'admin/impact').status_code==403
assert b.put(base+'updates/not-owned').status_code==404
c=login('testc'+suffix)
d=login('testd'+suffix)
def bookseat(session,seat):
 held=session.post(base+'holds',json={'items':[dict(item,seat=seat,price=round(item['price']*(1.02 if session is d else 1)))]})
 assert held.ok,held.text
 booked=session.post(base+'bookings',json=dict(token=held.json()['token'],names=['Demo Person'],extra=0,wallet=False))
 return booked.json()['pnr']
ref=bookseat(c,'3A')
other=bookseat(d,'3B')
def move(session,seat):
 return session.post(base+'bookings/'+ref+'/service',json={'id':item['id'],'seat':'3A','operation':'move','nextSeat':seat})
assert not move(d,'3C').ok
assert not move(c,'11A').ok
assert move(c,'3B').status_code==409
assert c.get(base+'state').json()['trips'][0]['seat']=='3A'
assert move(c,'3C').ok
assert c.get(base+'state').json()['trips'][0]['seat']=='3C'
print('Seat ownership, cabin restriction and conflict rollback passed')
