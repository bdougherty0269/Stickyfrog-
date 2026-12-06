"""Public-endpoint smoke test. Creates exactly one clearly marked synthetic request.
Prints its UUID for service-role cleanup; never uses owner credentials.
"""
import json,time,uuid,urllib.request,urllib.error

BASE='https://jwatfevnzgxovkxdeyvk.supabase.co'
KEY='sb_publishable_2IoHvgnp8AT3nV50B36lyA_VWKlmBKS'
def call(data,authorization=None):
 headers={'Content-Type':'application/json','Origin':'https://bdougherty0269.github.io','apikey':KEY}
 if authorization:headers['Authorization']=authorization
 req=urllib.request.Request(BASE+'/functions/v1/booking-requests',data=json.dumps(data).encode(),headers=headers)
 try:
  with urllib.request.urlopen(req,timeout=40) as response:return response.status,json.load(response)
 except urllib.error.HTTPError as error:return error.code,json.load(error)

identifier=str(uuid.uuid4())
status,data=call({'action':'challenge'});assert status==200,data
challenge=data['challenge'];time.sleep(2.2)
booking={'contactName':'AUTOMATED TEST - safe to delete','email':'booking-test-'+identifier+'@example.invalid','phone':'','venue':'AUTOMATED TEST - no event','location':'Tamaqua, PA (synthetic)','eventDate':'2027-06-12','startTime':'19:30','performanceType':'Stickyfrog full band','eventType':'Other','budget':'','details':'Synthetic verification request. No email or actual booking.','consent':True}
payload={'action':'submit','id':identifier,'challenge':challenge,'website':'','booking':booking}
status,first=call(payload);assert status==200 and first.get('received'),first
print(json.dumps({'createdSyntheticId':identifier}),flush=True)
status,replay=call(payload);assert status==200 and replay==first,replay
status,limited=call({**payload,'id':str(uuid.uuid4())});assert status==429 and limited.get('retryAfter',0)>0,limited
for action in ['list','status','delete']:
 status,body=call({'action':action,'id':identifier,'status':'contacted'});assert status==401,(action,status,body)
status,body=call({'action':'list'},'Bearer forged-owner-token');assert status==401,(status,body)
req=urllib.request.Request(BASE+'/rest/v1/booking_requests?select=id',headers={'apikey':KEY})
try:
 urllib.request.urlopen(req,timeout=30)
 raise AssertionError('Public table read unexpectedly succeeded')
except urllib.error.HTTPError as error:assert error.code in [401,403],error.code
print(json.dumps({'passed':['public submission','idempotent retry','server cooldown','private action denial','forged token rejection','direct table read denial'],'testId':identifier}),flush=True)
