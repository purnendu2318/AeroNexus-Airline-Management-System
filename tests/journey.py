import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 for w in [1366,390]:
  a=b.new_page(viewport={'width':w,'height':900})
  a.set_default_timeout(6000)
  a.on('pageerror',lambda e:print('ERROR',e))
  a.on('dialog',lambda d:(print('Dialog',d.message),d.accept()))
  url='http://127.0.0.1:8080/'
  a.goto(url)
  def shot(s):
   a.wait_for_timeout(600);a.screenshot(path=f'{s}{w}.png');print(s,w,a.evaluate('document.documentElement.scrollWidth-innerWidth'))
  def click(t):
   a.get_by_role('button',name=t,exact=True).first.click()
  def creds(name):
   if name!='admin':a.fill('[name=username]',name)
   a.fill('[name=password]',os.environ['AERO_ADMIN_PASSWORD']);a.click('form .primary')
  a.wait_for_selector('.cover11');shot('front12');click('Next story');shot('night12');click('Previous story');click('Flexible dates');assert a.locator('[data-date]').count()==28;click('Close')
  a.locator('[onclick="explore12()"]').first.click();a.wait_for_selector('#telemetry button');shot('explore12');click('See flights →');click('← Change search')
  a.select_option('[name=to]','CCU');click('Search flights →')
  click('Compare flights');shot('compare12');click('Choose AN 901')
  click('Create a passenger account');creds('roy'+str(w))
  click('1A');click('Continue');a.fill('main form input:not([type=checkbox])','Demo Passenger');a.click('form .primary')
  click('Change seat');a.locator('.chairs12').get_by_text('1B',exact=True).click();click('Confirm seat');a.wait_for_selector('text=Seat 1B')
  with a.expect_download() as d:click('Add to calendar')
  assert 'BEGIN:VEVENT' in d.value.path().read_text()
  click('Check in');a.wait_for_selector('.pass');click('My account');a.wait_for_selector('.next11');shot('profile12')
  click('Edit profile');a.fill('[name=nickname]','Demo Roy');click('Save changes');a.wait_for_selector('text=Demo Roy.')
  click('Help');a.fill('textarea','Where is my gate?');click('Send request');a.wait_for_selector('text=Where is my gate?')
  click('Sign out');a.wait_for_selector('.cover11');a.goto(url+'admin.html');creds('admin')
  a.wait_for_selector('#map11 svg');shot('staff12')
  click('Maintenance');a.fill('[name=date]','2035-01-02');click('Schedule inspection');a.wait_for_selector('text=Scheduled 2035-01-02');click('Bookings');a.wait_for_selector('td');click('Revenue');a.wait_for_selector('td');click('Support');a.fill('textarea','See your updated pass');click('Reply');a.wait_for_selector('text=See your updated pass')
  click('Flights');a.wait_for_selector('.service');a.locator('.service').filter(has_text='AN 901').get_by_text('Reassign',exact=True).click();a.select_option('[name=gate]','B2' if w==1366 else 'A1');click('Save assignment')
  a.wait_for_selector('dialog',state='hidden');click('Passenger updates');a.wait_for_selector('#table12 td');shot('impact12');click('Sign out');a.wait_for_selector('.login11');a.goto(url);click('Sign in');creds('roy'+str(w));a.wait_for_selector('.next11')
  click('Help');a.wait_for_selector('text=See your updated pass');click('My trips');a.wait_for_selector('.pass');assert ('B2' if w==1366 else 'A1') in a.inner_text('.pass')
  click('Acknowledge');a.wait_for_selector('button:has-text("Confirmed")')
  staff=b.new_page();staff.goto(url+'admin.html');staff.fill('[name=password]',os.environ['AERO_ADMIN_PASSWORD']);staff.click('form .primary');staff.get_by_role('button',name='Passenger updates',exact=True).click();staff.wait_for_selector('#table12 td:has-text("Confirmed")');staff.close()
  click('Cancel booking');a.wait_for_selector('text=Cancelled');print('Passed',w)
