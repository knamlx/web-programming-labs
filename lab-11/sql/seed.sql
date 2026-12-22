INSERT INTO pizzas(id,name,description,base_price) VALUES
 (1,'Классическая','Томатный соус и моцарелла',200),
 (2,'Белая','Сливочный соус и моцарелла',230) ON CONFLICT DO NOTHING;
INSERT INTO sizes(id,diameter,price) VALUES (1,25,150),(2,30,250),(3,35,350) ON CONFLICT DO NOTHING;
INSERT INTO bases(id,name,price) VALUES (1,'Классическая',0),(2,'Тонкая',0),(3,'Сырный борт',100) ON CONFLICT DO NOTHING;
INSERT INTO ingredients(id,name,category,price) VALUES
 (1,'Пепперони','Мясо',80),(2,'Шампиньоны','Овощи',40),(3,'Томаты','Овощи',30),
 (4,'Моцарелла','Сыры',50),(5,'Оливки','Овощи',40),(6,'Базилик','Зелень',30) ON CONFLICT DO NOTHING;
SELECT setval(pg_get_serial_sequence('pizzas','id'),(SELECT max(id) FROM pizzas));
SELECT setval(pg_get_serial_sequence('sizes','id'),(SELECT max(id) FROM sizes));
SELECT setval(pg_get_serial_sequence('bases','id'),(SELECT max(id) FROM bases));
SELECT setval(pg_get_serial_sequence('ingredients','id'),(SELECT max(id) FROM ingredients));
INSERT INTO sizes(diameter,price) VALUES (32,250) ON CONFLICT DO NOTHING;
INSERT INTO ingredients(name,category,price) VALUES
 ('Курица','Мясо',70),('Бекон','Мясо',70),('Перец','Овощи',30),
 ('Лук','Овощи',30),('Чеддер','Сыры',50),('Ветчина','Мясо',60),
 ('Песто','Соусы',40),('Барбекю','Соусы',30)
 ON CONFLICT DO NOTHING;
