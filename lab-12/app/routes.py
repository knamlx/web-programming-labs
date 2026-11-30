from flask import Blueprint,jsonify,request
from .db import connect
from .services import ApiError,identifier,validate,calculate,read_order,create,update,change_ingredient
api=Blueprint('api',__name__,url_prefix='/api')
@api.get('/health')
def health():
    with connect() as db: db.execute('SELECT 1')
    return jsonify(status='ok',database='PostgreSQL',backend='Python Flask')

def catalog(table):
    with connect() as db: return jsonify(db.execute(f'SELECT * FROM {table} ORDER BY id').fetchall())
for table in ('pizzas','sizes','bases','ingredients'):
    api.add_url_rule('/'+table,'catalog_'+table,lambda table=table:catalog(table),methods=['GET'])

@api.post('/quote')
def quote():
    data=validate(request.get_json(),False)
    with connect() as db: return jsonify(calculate(db,data))
@api.get('/orders')
def list_orders():
    with connect() as db:
        rows=db.execute('SELECT * FROM orders ORDER BY id DESC').fetchall()
        for row in rows: row['created_at']=row['created_at'].isoformat()
        return jsonify(rows)
@api.get('/orders/<order_id>')
def get_order(order_id):
    with connect() as db: return jsonify(read_order(db,identifier(order_id)))
@api.post('/orders')
def create_order(): return jsonify(create(request.get_json())),201
@api.put('/orders/<order_id>')
def update_order(order_id): return jsonify(update(identifier(order_id),request.get_json()))
@api.delete('/orders/<order_id>')
def delete_order(order_id):
    with connect() as db:
        value=identifier(order_id);read_order(db,value,True)
        db.execute('DELETE FROM orders WHERE id=%s',(value,))
    return '',204
@api.post('/orders/<order_id>/ingredients')
def add_ingredient(order_id):
    data=request.get_json()
    if not isinstance(data,dict) or type(data.get('ingredient_id')) is not int: raise ApiError(400,'Укажите ingredient_id.')
    return jsonify(change_ingredient(identifier(order_id),identifier(data['ingredient_id']),True))
@api.delete('/orders/<order_id>/ingredients/<ingredient_id>')
def remove_ingredient(order_id,ingredient_id): return jsonify(change_ingredient(identifier(order_id),identifier(ingredient_id),False))
