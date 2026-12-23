-- Выполняется только при первом создании демонстрационного пользователя.
INSERT INTO categories (user_id, name, color)
SELECT u.id, c.name, c.color FROM users u CROSS JOIN (VALUES
 ('Работа','#2563eb'), ('Учёба','#8051c7'), ('Личное','#09856a'), ('Дом','#bb570a')
) AS c(name,color) WHERE u.email='demo@example.test';

INSERT INTO tasks(user_id, category_id, title, description, status, priority, due_date)
SELECT u.id, c.id, t.title, t.description, t.status, t.priority, current_date + t.days
FROM (VALUES
 ('Работа','Сдать отчёт по проекту','Проверить расчёты и отправить итоговый файл руководителю.','in_progress','high',0),
 ('Учёба','Подготовиться к защите Flask','Показать запросы к API, схему PostgreSQL и результаты тестов.','new','high',1),
 ('Личное','Записаться к стоматологу','Выбрать вечернее время.','done','medium',1),
 ('Работа','Согласовать макет презентации','Обсудить с командой первые три слайда.','in_progress','medium',2),
 ('Дом','Купить продукты на неделю','Овощи, молоко, сыр и хлеб.','new','low',3),
 ('Учёба','Разобрать примеры SQL','Повторить LEFT JOIN и GROUP BY.','done','medium',4),
 ('Личное','Вернуть книги в библиотеку','','new','low',6)
) AS t(category_name,title,description,status,priority,days)
JOIN categories c ON c.name=t.category_name JOIN users u ON u.id=c.user_id
WHERE u.email='demo@example.test' ORDER BY t.days, t.title;

INSERT INTO comments(task_id,user_id,text)
SELECT id,user_id,'Осталось сверить итоговую таблицу с данными за месяц.'
FROM tasks WHERE title='Сдать отчёт по проекту'
AND user_id=(SELECT id FROM users WHERE email='demo@example.test');
