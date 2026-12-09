-- MindBridge - seed data
-- Run AFTER schema.sql, in pgAdmin Query Tool on the mindbridge database.
-- The three seeded test accounts all use the password: password123

INSERT INTO crisis_hotlines (name, phone, description) VALUES
    ('NCMH Crisis Hotline', '1553', 'National Center for Mental Health crisis line (nationwide, toll-free)'),
    ('NCMH Mobile', '0917-899-8727', 'National Center for Mental Health mobile crisis line'),
    ('Hopeline Philippines', '0917-558-4673', '24/7 emotional support and suicide prevention hotline'),
    ('In Touch Community Services', '(02) 8893-7603', 'Crisis line offering emotional support'),
    ('National Emergency Hotline', '911', 'Police, fire, and medical emergency response')
ON CONFLICT (phone) DO NOTHING;

INSERT INTO self_care_resources (title, category, description, steps) VALUES
    ('Slow breathing', 'breathing', 'Practice slow breathing in a quiet environment.',
     ARRAY['Find a quiet spot and sit comfortably.', 'Breathe in through your nose for 4 counts.', 'Hold for 4 counts, then exhale for 6 counts.', 'Repeat for 5 rounds.']),
    ('Gratitude journaling', 'reflection', 'Write down three things that went well today.',
     ARRAY['Set aside five minutes.', 'List three things that went well.', 'Add one sentence on why each mattered.']),
    ('Short walk or stretch', 'movement', 'Take a short walk or stretch for five minutes.',
     ARRAY['Stand up and stretch your arms and neck.', 'Walk for five minutes, indoors or outdoors.', 'Notice how your body feels afterward.']),
    ('5-4-3-2-1 grounding', 'grounding', 'Use a grounding exercise such as naming five senses.',
     ARRAY['Name 5 things you can see.', 'Name 4 things you can touch.', 'Name 3 things you can hear.', 'Name 2 things you can smell.', 'Name 1 thing you can taste.'])
ON CONFLICT (title) DO NOTHING;

INSERT INTO users (full_name, email, password_hash, role) VALUES
    ('Test User', 'user@mindbridge.test', '$2b$10$gPJ9Xcw6uFHzWfU4YvVhcuaz.IcB/NncIIOFyLy2jPGlRb/SqEACu', 'user'),
    ('Test Psychologist', 'psychologist@mindbridge.test', '$2b$10$Bp7QYcv63UVzXvk7aOI/cOJYkZBaaUASrgNZ66On/W0mknFmHTO/O', 'psychologist'),
    ('Test Admin', 'admin@mindbridge.test', '$2b$10$mwfOUsZH3zAAmkqthAnTce59DOG6BStWdq3VitRrzXpUwMI7iqspS', 'admin')
ON CONFLICT (email) DO NOTHING;

-- Quick verification
SELECT role, email FROM users ORDER BY role;
SELECT COUNT(*) AS hotlines FROM crisis_hotlines;
SELECT COUNT(*) AS self_care_resources FROM self_care_resources;
