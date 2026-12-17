-- Run this in Supabase -> SQL Editor (safe to re-run; seed data is inserted only once)

CREATE TABLE IF NOT EXISTS contacts (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  subject VARCHAR(160) NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS chat_messages (
  id SERIAL PRIMARY KEY,
  session_id VARCHAR(64) NOT NULL,
  role VARCHAR(12) NOT NULL CHECK (role IN ('user','assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_session_idx ON chat_messages(session_id);

CREATE TABLE IF NOT EXISTS faqs (
  id SERIAL PRIMARY KEY,
  q_en VARCHAR(255) NOT NULL, a_en TEXT NOT NULL,
  q_am VARCHAR(255) NOT NULL DEFAULT '', a_am TEXT NOT NULL DEFAULT '',
  keywords VARCHAR(255) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS projects (
  id SERIAL PRIMARY KEY,
  title_en VARCHAR(160) NOT NULL, title_am VARCHAR(160) NOT NULL DEFAULT '',
  desc_en VARCHAR(500) NOT NULL DEFAULT '', desc_am VARCHAR(500) NOT NULL DEFAULT '',
  tags VARCHAR(255) NOT NULL DEFAULT '',
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  link_url VARCHAR(500) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS testimonials (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  role_en VARCHAR(100) NOT NULL DEFAULT '', role_am VARCHAR(100) NOT NULL DEFAULT '',
  quote_en TEXT NOT NULL, quote_am TEXT NOT NULL DEFAULT '',
  rating INT NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  image_url VARCHAR(500) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS knowledge (
  id SERIAL PRIMARY KEY,
  title VARCHAR(160) NOT NULL,
  content TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

-- Security: block direct access with the public anon key (our server connects with the DB password and bypasses RLS)
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE faqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
IF NOT EXISTS (SELECT 1 FROM faqs) THEN
INSERT INTO faqs (q_en,a_en,q_am,a_am,keywords,sort_order) VALUES
('How much does a website cost?','Pricing depends on pages and features. Simple business websites start from around 7,000 ETB. Send us a message for a free quote.','ድር ጣቢያ ስንት ያስከፍላል?','ዋጋው እንደ ገጾቹ ብዛት እና እንደ ተፈለጉ ባህሪያት ይለያያል። ቀላል የንግድ ድር ጣቢያዎች ከ7,000 ብር አካባቢ ይጀምራሉ። ነፃ ግምት ለማግኘት መልእክት ይላኩልን።','cost price pricing website much birr etb quote ዋጋ ስንት ብር ድር ጣቢያ',1),
('Can you build a school management system?','Yes. We build custom school systems: student records, attendance, grades, fees and parent dashboards, tailored to your school.','የትምህርት ቤት አስተዳደር ሲስተም መገንባት ትችላላችሁ?','አዎ። የተማሪ መረጃ፣ ተገኝነት፣ ውጤት፣ ክፍያ እና የወላጅ ዳሽቦርድ ያለው ብጁ ሲስተም ለትምህርት ቤትዎ እንገነባለን።','school management system student attendance ትምህርት ቤት ሲስተም ተማሪ',2),
('Do you offer social media management?','Yes. We handle content creation, posting schedules, paid ads and brand strategy for Facebook, Instagram, TikTok and Telegram.','የማኅበራዊ ሚዲያ አስተዳደር ትሰጣላችሁ?','አዎ። ለFacebook፣ Instagram፣ TikTok እና Telegram የይዘት ዝግጅት፣ የልጥፍ መርሐግብር፣ የሚከፈልባቸው ማስታወቂያዎች እና የብራንድ ስልት እንሰጣለን።','social media management instagram facebook tiktok telegram ads content ማኅበራዊ ሚዲያ ማስታወቂያ',3),
('How long does a project take?','Websites usually take 1-3 weeks. Custom systems take 4-12 weeks depending on scope. We share a clear timeline before we start.','አንድ ፕሮጀክት ምን ያህል ጊዜ ይወስዳል?','ድር ጣቢያዎች በተለምዶ ከ1-3 ሳምንታት ይወስዳሉ። ብጁ ሲስተሞች እንደ ስፋታቸው ከ4-12 ሳምንታት። ከመጀመራችን በፊት ግልጽ የጊዜ ሰሌዳ እናካፍላለን።','long time take project duration timeline weeks ጊዜ ሳምንት ምን ያህል',4),
('What technologies do you use?','Next.js, React, Node.js, PostgreSQL, Supabase and Stripe for payments. We choose the stack that fits your goals.','ምን ቴክኖሎጂዎችን ትጠቀማላችሁ?','Next.js፣ React፣ Node.js፣ PostgreSQL፣ Supabase እና ለክፍያ Stripe። ለግብዎ የሚስማማውን እንመርጣለን።','technology technologies stack tech react next node ቴክኖሎጂ',5);
END IF;
IF NOT EXISTS (SELECT 1 FROM projects) THEN
INSERT INTO projects (title_en,title_am,desc_en,desc_am,tags,image_url,link_url,sort_order) VALUES
('Coffee Land Hotel – Digital Menu','ኮፊ ላንድ ሆቴል – ዲጂታል ሜኑ','Digital menu and ordering site for a hotel.','ለሆቴል የሚሆን ዲጂታል ሜኑ እና ማዘዣ ድር ጣቢያ።','React,Node.js,PostgreSQL','/images/proj-1.png','',1),
('School Management System','የትምህርት ቤት አስተዳደር ሲስተም','Students, grades, attendance and fees in one system.','ተማሪዎች፣ ውጤት፣ ተገኝነት እና ክፍያ በአንድ ሲስተም።','Next.js,Node.js,PostgreSQL','/images/proj-2.png','',2),
('E-commerce Website','የኢ-ኮሜርስ ድር ጣቢያ','Online store with secure payments.','ደህንነቱ የተጠበቀ ክፍያ ያለው የመስመር ላይ መደብር።','Next.js,Stripe,PostgreSQL','/images/proj-3.png','',3),
('Social Media Marketing Campaign','የማኅበራዊ ሚዲያ ማርኬቲንግ ዘመቻ','Content and ads that grew brand reach.','የብራንድ ተደራሽነትን ያሳደጉ ይዘት እና ማስታወቂያዎች።','Content Creation,Meta Ads','/images/proj-4.png','',4);
END IF;
IF NOT EXISTS (SELECT 1 FROM testimonials) THEN
INSERT INTO testimonials (name,role_en,role_am,quote_en,quote_am,rating,sort_order) VALUES
('Daniel Bekele','Business Owner','የንግድ ባለቤት','Micore Solutions built our website and it looks amazing! The team was professional, fast and very supportive throughout the process.','ማይኮር ሶሉሽንስ ድር ጣቢያችንን ሠርቷል፤ በጣም ግሩም ነው! ቡድኑ ባለሙያ፣ ፈጣን እና በሂደቱ በሙሉ ደጋፊ ነበር።',5,1),
('Selam Tadesse','School Director','የትምህርት ቤት ዳይሬክተር','They developed a custom management system for our school. It''s exactly what we needed — clean, reliable and easy to use.','ለትምህርት ቤታችን ብጁ የአስተዳደር ሲስተም ሠሩልን። እኛ የምንፈልገው ልክ ይህንኑ ነበር — ንጹሕ፣ አስተማማኝ እና ለመጠቀም ቀላል።',5,2),
('Abel Mamo','Startup Founder','የስታርትአፕ መስራች','Their social media marketing really boosted our brand visibility. We saw real growth in engagement and sales.','የማኅበራዊ ሚዲያ ማርኬቲንግ ሥራቸው የብራንዳችንን ታይነት በእውነት አሳድጓል። በተሳትፎ እና በሽያጭ እውነተኛ ዕድገት አይተናል።',5,3);
END IF;
IF NOT EXISTS (SELECT 1 FROM knowledge) THEN
INSERT INTO knowledge (title,content,sort_order) VALUES
('About Micore Solutions','Micore Solutions is a digital agency in Jimma, Ethiopia. Services: website development (React, Next.js, e-commerce, UI/UX), system development (custom management systems, ERPs, dashboards, API integrations) and social media marketing (content creation, ads, brand strategy). Slogan: We Build Digital Success.',1),
('Contact','WhatsApp: +251 988 494 571. Email: info@micore.com. Location: Jimma, Ethiopia. Visitors can also use the contact form on the website for a free quote.',2);
END IF;
END $$;
