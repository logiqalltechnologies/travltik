import type pg from 'pg';

let ieltsInitialized = false;

export async function ensureIeltsSchema(pool: pg.Pool): Promise<void> {
  if (ieltsInitialized) return;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ielts_tests (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      title VARCHAR(255) NOT NULL,
      type VARCHAR(50) NOT NULL DEFAULT 'sectional',
      section VARCHAR(50) NOT NULL,
      duration_minutes INTEGER NOT NULL,
      created_at TIMESTAMP NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ielts_questions (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      test_id UUID NOT NULL REFERENCES ielts_tests(id) ON DELETE CASCADE,
      question_text TEXT NOT NULL,
      passage_text TEXT,
      audio_url VARCHAR(500),
      options JSONB,
      correct_answer TEXT,
      question_type VARCHAR(50) NOT NULL
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ielts_attempts (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id VARCHAR(128) NOT NULL,
      test_id UUID NOT NULL REFERENCES ielts_tests(id) ON DELETE CASCADE,
      status VARCHAR(20) NOT NULL DEFAULT 'in_progress',
      score JSONB,
      started_at TIMESTAMP NOT NULL DEFAULT NOW(),
      completed_at TIMESTAMP
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ielts_answers (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      attempt_id UUID NOT NULL REFERENCES ielts_attempts(id) ON DELETE CASCADE,
      question_id UUID NOT NULL REFERENCES ielts_questions(id) ON DELETE CASCADE,
      user_answer TEXT NOT NULL
    );
  `);

  // Seed initial real IELTS mock tests only if table is empty
  const countRes = await pool.query('SELECT COUNT(*)::int AS cnt FROM ielts_tests');
  if ((countRes.rows[0]?.cnt ?? 0) === 0) {
    // 1. Academic Reading Mock Test
    const rTest = await pool.query(
      `INSERT INTO ielts_tests (title, type, section, duration_minutes)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['IELTS Academic Reading — Urban Microclimates & Green Architecture', 'sectional', 'reading', 20]
    );
    const readingId = rTest.rows[0].id;
    const readingPassage = `Over the past three decades, rapid urbanization has intensified the Urban Heat Island (UHI) effect, causing metropolitan centers to record daytime temperatures up to 4°C higher than surrounding rural landscapes. Concrete and asphalt surfaces absorb short-wave solar radiation throughout the afternoon and release it slowly after sunset, elevating nocturnal cooling demand and straining municipal power grids.\n\nIn response, cities such as Singapore, Milan, and Toronto have mandated biophilic building codes that integrate vertical forests, high-albedo cool roofs, and permeable streetscapes. Empirical studies conducted by the Urban Climate Institute demonstrate that vegetated facades reduce exterior wall surface temperatures by 11°C to 15°C while filtering particulate matter (PM2.5) by nearly 18% along dense transit corridors. However, structural engineers caution that retrofitting older masonry buildings requires reinforced waterproofing membranes and lightweight soil substrates to avoid excessive dead-load stress.`;

    await pool.query(
      `INSERT INTO ielts_questions (test_id, question_text, passage_text, options, correct_answer, question_type) VALUES
       ($1, $2, $3, $4, $5, 'mcq'),
       ($1, $6, $3, $7, $8, 'mcq'),
       ($1, $9, $3, NULL, $10, 'fill_blank')`,
      [
        readingId,
        'What is the primary cause of the Urban Heat Island (UHI) effect mentioned in the passage?',
        readingPassage,
        JSON.stringify([
          'Excessive vehicle emissions during rush hour',
          'Absorption and slow release of solar radiation by concrete and asphalt',
          'Lack of municipal power grids in rural landscapes',
          'High humidity levels near coastal cities'
        ]),
        'Absorption and slow release of solar radiation by concrete and asphalt',
        'By how much can vegetated facades reduce exterior wall surface temperatures according to the Urban Climate Institute?',
        JSON.stringify(['Up to 4°C', 'Nearly 18%', '11°C to 15°C', '20°C to 25°C']),
        '11°C to 15°C',
        'Complete the sentence: Retrofitting older masonry buildings requires reinforced waterproofing membranes and lightweight ________ substrates.',
        'soil'
      ]
    );

    // 2. Academic Writing Task 2 Mock Test (AI Scored)
    const wTest = await pool.query(
      `INSERT INTO ielts_tests (title, type, section, duration_minutes)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['IELTS Academic Writing Task 2 — Remote Work & Global Mobility', 'sectional', 'writing', 40]
    );
    await pool.query(
      `INSERT INTO ielts_questions (test_id, question_text, passage_text, options, correct_answer, question_type)
       VALUES ($1, $2, $3, NULL, NULL, 'essay')`,
      [
        wTest.rows[0].id,
        'Many countries now offer digital nomad visas allowing skilled professionals to work remotely while living abroad. Do the advantages of this trend for host countries outweigh the disadvantages? Give reasons for your answer and include any relevant examples from your own knowledge or experience. (Write at least 250 words.)',
        'IELTS Writing Task 2 Assessment Criteria:\n• Task Response: Address all parts of the prompt with a clear position.\n• Coherence & Cohesion: Organize ideas into clear paragraphs with logical progression.\n• Lexical Resource: Use precise, varied academic vocabulary.\n• Grammatical Range & Accuracy: Use complex sentence structures accurately.',
      ]
    );

    // 3. IELTS Listening Mock Test
    const lTest = await pool.query(
      `INSERT INTO ielts_tests (title, type, section, duration_minutes)
       VALUES ($1, $2, $3, $4) RETURNING id`,
      ['IELTS Listening Section 1 — University Accommodation Inquiry', 'sectional', 'listening', 15]
    );
    await pool.query(
      `INSERT INTO ielts_questions (test_id, question_text, passage_text, audio_url, options, correct_answer, question_type) VALUES
       ($1, $2, $3, $4, $5, $6, 'mcq'),
       ($1, $7, $3, $4, NULL, $8, 'fill_blank')`,
      [
        lTest.rows[0].id,
        'Which type of accommodation does the student initially prefer for the autumn semester?',
        'Audio Transcript Summary: A postgraduate student calls the University Housing Office to ask about on-campus studio apartments versus shared townhouses near Northgate Station. The advisor explains that studios cost £195 per week including utilities and require a refundable deposit.',
        'https://actions.google.com/sounds/v1/ambiences/coffee_shop.ogg',
        JSON.stringify(['Shared townhouse', 'On-campus studio apartment', 'Homestay family', 'Private hostel']),
        'On-campus studio apartment',
        'How much is the weekly rent (in pounds) for the studio apartment including utilities? (Enter the number only)',
        '195'
      ]
    );
  }

  ieltsInitialized = true;
}
