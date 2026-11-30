from .db import connect
class ApiError(Exception):
    def __init__(self,status,message):
        super().__init__(message)
        self.status=status

def identifier(value):
    text=str(value)
    if not text.isascii() or not text.isdigit() or text.startswith('0') or len(text)>9:
        raise ApiError(400,'ID должен быть положительным целым числом.')
    return int(text)

def validate(data,customer=True):
    if not isinstance(data,dict): raise ApiError(400,'Ожидается JSON-объект.')
    for key in ('pizza_id','size_id','base_id'):
        if type(data.get(key)) is not int or not 1<=data[key]<=999999999: raise ApiError(400,f'Некорректное поле {key}.')
    ids=data.get('ingredient_ids')
    if not isinstance(ids,list) or len(ids)>50 or any(type(x) is not int or not 1<=x<=999999999 for x in ids):
        raise ApiError(400,'ingredient_ids должен быть массивом ID.')
    if len(set(ids))!=len(ids): raise ApiError(400,'Ингредиенты не должны повторяться.')
    if customer and (not isinstance(data.get('customer'),str) or not 1<=len(data['customer'].strip())<=100):
        raise ApiError(400,'Укажите имя заказчика длиной до 100 символов.')
    if 'status' in data and data['status'] not in ('draft','confirmed','cancelled'): raise ApiError(400,'Недопустимый статус заказа.')
    result=dict(data)
    if isinstance(result.get('customer'),str): result['customer']=result['customer'].strip()
    return result

def calculate(db,data):
    pizza=db.execute('SELECT * FROM pizzas WHERE id=%s',(data['pizza_id'],)).fetchone()
    size=db.execute('SELECT * FROM sizes WHERE id=%s',(data['size_id'],)).fetchone()
    base=db.execute('SELECT * FROM bases WHERE id=%s',(data['base_id'],)).fetchone()
    ingredients=db.execute('SELECT * FROM ingredients WHERE id=ANY(%s::int[]) ORDER BY id',(data['ingredient_ids'],)).fetchall()
    if not pizza or not size or not base or len(ingredients)!=len(data['ingredient_ids']):
        raise ApiError(400,'Пицца, размер, основа или ингредиент не найдены.')
    return dict(pizza=pizza,size=size,base=base,ingredients=ingredients,total=pizza['base_price']+size['price']+base['price']+sum(x['price'] for x in ingredients))

def read_order(db,order_id,lock=False):
    order=db.execute('SELECT * FROM orders WHERE id=%s'+(' FOR UPDATE' if lock else ''),(order_id,)).fetchone()
    if not order: raise ApiError(404,'Заказ не найден.')
    order['created_at']=order['created_at'].isoformat()
    ingredients=db.execute('SELECT i.* FROM ingredients i JOIN order_ingredients oi ON i.id=oi.ingredient_id WHERE oi.order_id=%s ORDER BY i.id',(order_id,)).fetchall()
    for name in ('pizza','size','base'):
        table={'pizza':'pizzas','size':'sizes','base':'bases'}[name]
        order[name]=db.execute(f'SELECT * FROM {table} WHERE id=%s',(order[f'{name}_id'],)).fetchone()
    return dict(order,ingredients=ingredients,ingredient_ids=[x['id'] for x in ingredients])

def write_items(db,order_id,ids):
    db.execute('DELETE FROM order_ingredients WHERE order_id=%s',(order_id,))
    for item in ids: db.execute('INSERT INTO order_ingredients(order_id,ingredient_id) VALUES(%s,%s)',(order_id,item))

def create(data):
    data=validate(data)
    if data.get('status')=='cancelled': raise ApiError(400,'Нельзя создать отменённый заказ.')
    with connect() as db:
        quote=calculate(db,data)
        row=db.execute('INSERT INTO orders(pizza_id,size_id,base_id,customer,status,total) VALUES(%s,%s,%s,%s,%s,%s) RETURNING id',(data['pizza_id'],data['size_id'],data['base_id'],data['customer'],data.get('status','draft'),quote['total'])).fetchone()
        write_items(db,row['id'],data['ingredient_ids'])
        return read_order(db,row['id'])

def update(order_id,data):
    data=validate(data)
    with connect() as db:
        old=read_order(db,order_id,True)
        if old['status']=='cancelled': raise ApiError(409,'Отменённый заказ нельзя изменить.')
        quote=calculate(db,data)
        db.execute('UPDATE orders SET pizza_id=%s,size_id=%s,base_id=%s,customer=%s,status=%s,total=%s WHERE id=%s',(data['pizza_id'],data['size_id'],data['base_id'],data['customer'],data.get('status',old['status']),quote['total'],order_id))
        write_items(db,order_id,data['ingredient_ids'])
        return read_order(db,order_id)

def change_ingredient(order_id,ingredient_id,add):
    with connect() as db:
        old=read_order(db,order_id,True)
        if old['status']=='cancelled': raise ApiError(409,'Отменённый заказ нельзя изменить.')
        ids=set(old['ingredient_ids'])
        if add and ingredient_id in ids: raise ApiError(409,'Ингредиент уже добавлен.')
        if not add and ingredient_id not in ids: raise ApiError(404,'В заказе нет такого ингредиента.')
        if add: ids.add(ingredient_id)
        else: ids.remove(ingredient_id)
        data=dict(old,ingredient_ids=sorted(ids));quote=calculate(db,data)
        write_items(db,order_id,data['ingredient_ids'])
        db.execute('UPDATE orders SET total=%s WHERE id=%s',(quote['total'],order_id))
        return read_order(db,order_id)
