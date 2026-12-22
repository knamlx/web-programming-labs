-- Обновляем только исходные демонстрационные позиции без заказов.
UPDATE ingredients i SET price = t.new_price
FROM (VALUES ('Пепперони',90,80),('Шампиньоны',60,40),('Томаты',50,30),
             ('Моцарелла',80,50),('Оливки',50,40)) AS t(name,old_price,new_price)
WHERE i.name = t.name AND i.price=t.old_price
AND NOT EXISTS (SELECT 1 FROM order_ingredients oi WHERE oi.ingredient_id=i.id);
UPDATE bases SET name='Классическая'
WHERE id=1 AND name='Традиционная'
AND NOT EXISTS (SELECT 1 FROM bases WHERE name='Классическая')
AND NOT EXISTS (SELECT 1 FROM orders WHERE base_id=1);
