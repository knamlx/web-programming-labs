"""Integration checks against a running application and real PostgreSQL.
Run: python tests/test_api.py [http://127.0.0.1:3011]
"""
import json,sys,unittest
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from concurrent.futures import ThreadPoolExecutor
BASE=sys.argv.pop(1) if len(sys.argv)>1 and sys.argv[1].startswith('http') else 'http://127.0.0.1:3011'
def call(path,method='GET',data=None,raw=None):
    body=raw if raw is not None else json.dumps(data).encode() if data is not None else None
    req=Request(BASE+'/api'+path,data=body,method=method,headers={'Content-Type':'application/json'})
    try: response=urlopen(req,timeout=10)
    except HTTPError as e: response=e
    with response:
        content=response.read()
        return response.status,json.loads(content) if content else None

class PizzaAPI(unittest.TestCase):
    def setUp(self): self.ids=[]
    def tearDown(self):
        for value in self.ids: call(f'/orders/{value}','DELETE')
    def payload(self,**changes):
        return dict(pizza_id=1,size_id=2,base_id=1,ingredient_ids=[1,2],customer='Проверка API',**changes)
    def create(self,data=None):
        code,row=call('/orders','POST',data or self.payload())
        self.assertEqual(code,201,row);self.ids.append(row['id']);return row
    def test_01_health_and_catalogs(self):
        self.assertEqual(call('/health')[0],200)
        for name,count in [('pizzas',2),('sizes',3),('bases',3),('ingredients',6)]:
            code,rows=call('/'+name);self.assertEqual(code,200);self.assertGreaterEqual(len(rows),count)
    def test_02_quote_and_client_price(self):
        data=self.payload();data['total']=1
        code,result=call('/quote','POST',data);self.assertEqual(code,200);self.assertEqual(result['total'],570)
        row=self.create(data);self.assertEqual(row['total'],570)
    def test_03_empty_ingredients_and_size_base(self):
        data=self.payload();data.update(size_id=3,base_id=3,ingredient_ids=[])
        self.assertEqual(call('/quote','POST',data)[1]['total'],650)
    def test_04_crud_and_cancel(self):
        row=self.create();path=f"/orders/{row['id']}"
        self.assertEqual(call(path)[1]['ingredient_ids'],[1,2])
        self.assertTrue(any(x['id']==row['id'] for x in call('/orders')[1]))
        data=self.payload();data.update(size_id=3,base_id=3,ingredient_ids=[3],status='confirmed')
        code,updated=call(path,'PUT',data);self.assertEqual(code,200);self.assertEqual(updated['total'],680)
        data['status']='cancelled';self.assertEqual(call(path,'PUT',data)[1]['status'],'cancelled')
        self.assertEqual(call(path,'PUT',data)[0],409)
        self.assertEqual(call(path,'DELETE')[0],204);self.ids.remove(row['id'])
        self.assertEqual(call(path)[0],404)
    def test_05_ingredient_mutations(self):
        row=self.create();path=f"/orders/{row['id']}/ingredients"
        self.assertEqual(call(path,'POST',{'ingredient_id':3})[1]['total'],600)
        self.assertEqual(call(path,'POST',{'ingredient_id':3})[0],409)
        self.assertEqual(call(path+'/1','DELETE')[1]['total'],520)
        self.assertEqual(call(path+'/1','DELETE')[0],404)
        self.assertEqual(call(path,'POST',{'ingredient_id':999999})[0],400)
        self.assertEqual(call(f"/orders/{row['id']}")[1]['total'],520)
    def test_06_invalid_data_and_rollback(self):
        before=len(call('/orders')[1])
        cases=[{},[],None,42,True]
        for patch in [{'customer':'   '},{'size_id':0},{'pizza_id':999999},{'base_id':-1},{'ingredient_ids':[1,1]},{'ingredient_ids':[999999]},{'ingredient_ids':['1']},{'ingredient_ids':[True]},{'status':'bad'}]:
            data=self.payload();data.update(patch);cases.append(data)
        for data in cases:
            with self.subTest(data=data): self.assertEqual(call('/orders','POST',raw=json.dumps(data).encode())[0],400)
        self.assertEqual(len(call('/orders')[1]),before)
        row=self.create();path=f"/orders/{row['id']}";data=self.payload();data['ingredient_ids']=[999999]
        self.assertEqual(call(path,'PUT',data)[0],400)
        current=call(path)[1];self.assertEqual(current['total'],570);self.assertEqual(current['ingredient_ids'],[1,2])
    def test_07_bad_ids_and_json(self):
        for value in ['abc','0','-1','1.2','999999999999999999999']:
            with self.subTest(id=value):self.assertEqual(call('/orders/'+value)[0],400)
        self.assertEqual(call('/orders/999999999')[0],404)
        self.assertEqual(call('/orders','POST',raw=b'{broken')[0],400)
        self.assertEqual(call('/not-found')[0],404)
    def test_08_concurrent_add(self):
        row=self.create();path=f"/orders/{row['id']}/ingredients"
        with ThreadPoolExecutor(max_workers=2) as executor:
            codes=list(executor.map(lambda _:call(path,'POST',{'ingredient_id':3})[0],range(2)))
        self.assertEqual(sorted(codes),[200,409])
        result=call(f"/orders/{row['id']}")[1];self.assertEqual(result['total'],600);self.assertEqual(result['ingredient_ids'],[1,2,3])

    def test_09_catalog_crud(self):
        for table, data in {
            'pizzas':dict(name='Проверка',description='Соус',base_price=120),
            'sizes':dict(diameter=123,price=150),
            'bases':dict(name='Тестовая основа',price=0),
            'ingredients':dict(name='Тестовый сыр',category='Сыры',price=20)
        }.items():
            with self.subTest(table=table):
                key='base_price' if table=='pizzas' else 'price'
                path='/'+table
                self.assertEqual(call(path,'POST',{**data,key:-1})[0],400)
                self.assertEqual(call(path,'POST',{})[0],400)
                code,item=call(path,'POST',data)
                self.assertEqual(code,201,item)
                url=path+'/'+str(item['id'])
                try:
                    self.assertEqual(call(url),(200,item))
                    edited={**data,key:135}
                    self.assertEqual(call(url,'PUT',edited)[1][key],135)
                    self.assertEqual(call(url,'PUT',{**data,key:'abc'})[0],400)
                    self.assertEqual(call(url)[1][key],135)
                finally:
                    self.assertEqual(call(url,'DELETE')[0],204)
                self.assertEqual(call(url)[0],404)

    def test_10_catalog_constraints(self):
        self.create()
        self.assertEqual(call('/sizes','POST',dict(diameter=30,price=100))[0],409)
        self.assertIn('Мясо',call('/ingredients/categories')[1])
        code,items=call('/ingredients')
        self.assertEqual(code,200)
        row=next(x for x in items if x['id']==1)
        self.assertEqual(call('/ingredients/1','PUT',{**row,'price':12})[0],409)
        self.assertEqual(call('/ingredients/1','DELETE')[0],409)
        self.assertEqual(call('/ingredients/1')[1],row)

    def test_11_sample_order_status(self):
        data=self.payload()
        sizes=call('/sizes')[1]
        data['size_id']=next(x['id'] for x in sizes if x['diameter']==32)
        ingredients=call('/ingredients')[1]
        prices={'Пепперони':80,'Шампиньоны':40,'Оливки':40,'Моцарелла':50,'Перец':30}
        data['ingredient_ids']=[x['id'] for x in ingredients if x['name'] in prices]
        self.assertEqual({x['name']:x['price'] for x in ingredients if x['name'] in prices},prices)
        quote=call('/quote','POST',data)[1]
        self.assertEqual(quote['total'],690)
        row=self.create(data)
        self.assertEqual(row['status'],'draft')
        path=f"/orders/{row['id']}/status"
        self.assertEqual(call(path,'PUT',{'status':'invalid'})[0],400)
        for status in ('confirmed','cancelled'):
            code,updated=call(path,'PUT',dict(status=status,total=0))
            self.assertEqual(code,200)
            self.assertEqual(updated['total'],690)
            self.assertEqual(updated['status'],status)
        self.assertEqual(call(path,'PUT',{'status':'confirmed'})[0],409)
        self.assertEqual(call(path[:-7]+'/ingredients','POST',{'ingredient_id':6})[0],409)

if __name__=='__main__':unittest.main(verbosity=2)
