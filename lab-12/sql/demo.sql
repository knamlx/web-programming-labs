\conninfo
\dt public.*
\d tasks
\d comments
SELECT id,full_name,email,role,is_active FROM users ORDER BY id LIMIT 20;
SELECT id,user_id,name,color FROM categories ORDER BY id LIMIT 20;
SELECT id,user_id,category_id,title,status,priority,due_date FROM tasks ORDER BY id DESC LIMIT 20;
SELECT id,task_id,user_id,text FROM comments ORDER BY id DESC LIMIT 20;

\echo 'Задачи, авторы, категории и число комментариев'
SELECT t.id, u.full_name AS owner, t.title, c.name AS category,
       t.status, t.priority, t.due_date, count(m.id) AS comments
FROM tasks t
JOIN users u ON u.id = t.user_id
LEFT JOIN categories c ON c.id = t.category_id
LEFT JOIN comments m ON m.task_id = t.id
GROUP BY t.id, u.full_name, c.name
ORDER BY t.id DESC LIMIT 15;

\echo 'Обновить — \\i sql/demo.sql    Таблицы — \\dt    Структура — \\d tasks    Выход — \\q'
