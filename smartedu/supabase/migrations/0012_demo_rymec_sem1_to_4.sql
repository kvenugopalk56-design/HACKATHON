-- ============================================================================
-- SmartEdu — Migration 0012: Semesters 1–4 Demo Academic Data (150 Students)
-- Strictly tagged is_demo = true and linked to demo_data_batches.
-- Deleting the demo batch removes ONLY synthetic academic records, never real students.
-- ============================================================================

DO $$
DECLARE
  v_dept_id uuid;
  v_ay_id uuid;
  v_batch_id uuid;
BEGIN
  SELECT id INTO v_dept_id FROM public.departments WHERE code = 'CSE' LIMIT 1;
  SELECT id INTO v_ay_id FROM public.academic_years WHERE department_id = v_dept_id AND year_label = '2025–26' LIMIT 1;

  -- Create or reuse demo batch
  INSERT INTO public.demo_data_batches (batch_label, description, record_count, is_active)
  VALUES (
    'RYMEC CSE 150 Students — Semesters 1–4 (DEMO DATA)',
    'Synthetic attendance, marks, SGPA, CGPA, and risk records for Semesters 1–4.',
    150,
    true
  )
  RETURNING id INTO v_batch_id;

  -- Ensure configurable sample subjects exist for Semesters 1–4
  INSERT INTO public.subjects (department_id, semester_id, academic_year_id, subject_code, subject_name, scheme, is_active)
  SELECT v_dept_id, sem.id, v_ay_id, s.code, s.name, '2022 Scheme', true
  FROM (VALUES
    (1, 'DEMO101', 'Engineering Mathematics I (Demo)'),
    (1, 'DEMO102', 'Programming in C (Demo)'),
    (2, 'DEMO201', 'Engineering Mathematics II (Demo)'),
    (2, 'DEMO202', 'Python Programming (Demo)'),
    (3, 'DEMO301', 'Data Structures & Applications (Demo)'),
    (3, 'DEMO302', 'Operating Systems (Demo)'),
    (4, 'DEMO401', 'Analysis & Design of Algorithms (Demo)'),
    (4, 'DEMO402', 'Database Management Systems (Demo)')
  ) AS s(sem_num, code, name)
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number = s.sem_num
  ON CONFLICT (department_id, subject_code, scheme) DO NOTHING;

  INSERT INTO public.subject_credits (subject_id, credits, max_internal_marks, max_assignment_marks, max_external_marks, max_total_marks, passing_marks, min_attendance_pct)
  SELECT sub.id, 4, 50, 0, 50, 100, 40, 75
  FROM public.subjects sub
  WHERE sub.department_id = v_dept_id AND sub.subject_code LIKE 'DEMO%'
  ON CONFLICT (subject_id) DO NOTHING;

  -- Ensure all 150 students exist (if 0011 wasn't run yet, insert them; otherwise update current_semester = 4)
  WITH raw_stu (usn, full_name, sec_name, idx) AS (
    VALUES
  ('3VC24CS001', 'A S SWATHI', 'A', 0),
  ('3VC24CS002', 'ABDUL KHADEER BASHA', 'A', 1),
  ('3VC24CS003', 'ABHISHEK', 'A', 2),
  ('3VC24CS004', 'AFSANA', 'A', 3),
  ('3VC24CS005', 'AISHWARYA', 'A', 4),
  ('3VC24CS012', 'ANKITHA B', 'A', 5),
  ('3VC24CS013', 'ANKITHA R', 'A', 6),
  ('3VC24CS014', 'ANUSHA H K', 'A', 7),
  ('3VC24CS015', 'ARUNDHATHI M', 'A', 8),
  ('3VC24CS016', 'AVINASH REDDY', 'A', 9),
  ('3VC24CS017', 'B AKSHAYA', 'A', 10),
  ('3VC24CS025', 'BHUMIKA', 'A', 11),
  ('3VC24CS026', 'BINDU A', 'A', 12),
  ('3VC24CS027', 'C NETRAVATI', 'A', 13),
  ('3VC24CS028', 'C THEJASWINI', 'A', 14),
  ('3VC24CS035', 'DEVARAJ', 'A', 15),
  ('3VC24CS036', 'DHRUVIKA V', 'A', 16),
  ('3VC24CS037', 'E NIKHIL', 'A', 17),
  ('3VC24CS038', 'EESHA DEVI B', 'A', 18),
  ('3VC24CS039', 'FARHEEN NAAZ N', 'A', 19),
  ('3VC24CS045', 'GURUSWAMY', 'A', 20),
  ('3VC24CS047', 'HAGARI GADDE KRISHNA', 'A', 21),
  ('3VC24CS048', 'HARINI', 'A', 22),
  ('3VC24CS049', 'ISMAIL ZABIULLA S', 'A', 23),
  ('3VC24CS056', 'K SHRUTHI REDDY', 'A', 24),
  ('3VC24CS058', 'K VENU GOPAL', 'A', 25),
  ('3VC24CS059', 'KALYANI', 'A', 26),
  ('3VC24CS060', 'KARTHIK G DONNI', 'A', 27),
  ('3VC24CS066', 'KIRAN T', 'A', 28),
  ('3VC24CS068', 'KOUSHALLYABAYI', 'A', 29),
  ('3VC24CS070', 'LATHA B N', 'A', 30),
  ('3VC24CS071', 'M E AKASH BANAKARA', 'A', 31),
  ('3VC24CS072', 'M ERAMMA', 'A', 32),
  ('3VC24CS073', 'M L KARTHIK', 'A', 33),
  ('3VC24CS080', 'MEENA KUMARI', 'A', 34),
  ('3VC24CS082', 'MEHR NAZ P', 'A', 35),
  ('3VC24CS083', 'MEHREEN ZAARA', 'A', 36),
  ('3VC24CS085', 'MOHAMMED SHAHID', 'A', 37),
  ('3VC24CS086', 'MUJAHEED HUSSAIN', 'A', 38),
  ('3VC24CS087', 'MULLA MOAHAMMED AREEBUDDIN', 'A', 39),
  ('3VC24CS092', 'NEELIMA S M', 'A', 40),
  ('3VC24CS095', 'PAVANKUMAR N', 'A', 41),
  ('3VC24CS096', 'PAVITHRA R', 'A', 42),
  ('3VC24CS097', 'POOJA', 'A', 43),
  ('3VC24CS098', 'PRAGATHI M', 'A', 44),
  ('3VC24CS099', 'PRAVYKYA K', 'A', 45),
  ('3VC24CS100', 'R LEKHAN', 'A', 46),
  ('3VC24CS107', 'RANJITHA M B', 'A', 47),
  ('3VC24CS108', 'RANJITHA S K', 'A', 48),
  ('3VC24CS109', 'REDDYMASI RAKSHITHA', 'A', 49),
  ('3VC24CS110', 'RODNEY AARON BOON', 'A', 50),
  ('3VC24CS112', 'S N DIVYASHRI', 'A', 51),
  ('3VC24CS116', 'SANGEETHA BIRAJANAVAR', 'A', 52),
  ('3VC24CS120', 'SANJANA K', 'A', 53),
  ('3VC24CS128', 'SNEHA K', 'A', 54),
  ('3VC24CS137', 'T ANUPAMA REDDY', 'A', 55),
  ('3VC24CS138', 'T HIMA BINDU CHOWDARY', 'A', 56),
  ('3VC24CS139', 'T M SPOORTHI', 'A', 57),
  ('3VC24CS147', 'VAISHNAVI', 'A', 58),
  ('3VC24CS006', 'AJAY K H', 'B', 59),
  ('3VC24CS007', 'AKSHAY G', 'B', 60),
  ('3VC24CS008', 'AKSHAY KUMAR M', 'B', 61),
  ('3VC24CS009', 'ALIYA TABASSUM', 'B', 62),
  ('3VC24CS010', 'AMARANATHA H', 'B', 63),
  ('3VC24CS018', 'B KISHOR KUMAR REDDY', 'B', 64),
  ('3VC24CS019', 'B MAZID MAQBUL', 'B', 65),
  ('3VC24CS020', 'B RAMYA', 'B', 66),
  ('3VC24CS021', 'B VEERENDRA', 'B', 67),
  ('3VC24CS022', 'B VEERESHA', 'B', 68),
  ('3VC24CS023', 'BASAVARAJ', 'B', 69),
  ('3VC24CS029', 'CHAITRA KOTAGI', 'B', 70),
  ('3VC24CS030', 'CHANDBEE', 'B', 71),
  ('3VC24CS031', 'CHARANJIT PATIL', 'B', 72),
  ('3VC24CS032', 'CHINTANA', 'B', 73),
  ('3VC24CS033', 'D BHARGAVA REDDY', 'B', 74),
  ('3VC24CS034', 'DARSHAN', 'B', 75),
  ('3VC24CS040', 'G H SWAPNA', 'B', 76),
  ('3VC24CS042', 'GADILINGA D', 'B', 77),
  ('3VC24CS043', 'GANESH G', 'B', 78),
  ('3VC24CS044', 'GURUNATH DHANNU CHAVAN', 'B', 79),
  ('3VC24CS046', 'H VISHWAPRASAD', 'B', 80),
  ('3VC24CS050', 'K A BHARGAVI', 'B', 81),
  ('3VC24CS052', 'K BHASKAR', 'B', 82),
  ('3VC24CS053', 'K KEDARANATHA', 'B', 83),
  ('3VC24CS054', 'K NANDINI', 'B', 84),
  ('3VC24CS055', 'K RADHIKA', 'B', 85),
  ('3VC24CS057', 'K V TANUSHREE', 'B', 86),
  ('3VC24CS061', 'KAVERI BALI', 'B', 87),
  ('3VC24CS062', 'KAVYA D', 'B', 88),
  ('3VC24CS063', 'KAVYA K', 'B', 89),
  ('3VC24CS064', 'KEERTHANA SHETTY', 'B', 90),
  ('3VC24CS065', 'KEERTHI ARALI', 'B', 91),
  ('3VC24CS069', 'LAKSHMANA S', 'B', 92),
  ('3VC24CS074', 'M P VIJAYAKUMARI', 'B', 93),
  ('3VC24CS076', 'MALLIKA', 'B', 94),
  ('3VC24CS078', 'MANYA B S', 'B', 95),
  ('3VC24CS079', 'MASUL MOHAMMED', 'B', 96),
  ('3VC24CS081', 'MEGHAMALA G', 'B', 97),
  ('3VC24CS088', 'NAGA GANESH ROHIT EMANI', 'B', 98),
  ('3VC24CS089', 'NAGENDRAREDDY', 'B', 99),
  ('3VC24CS091', 'NANDISH NAYAKA', 'B', 100),
  ('3VC24CS093', 'NORA PURVA TUKARAM', 'B', 101),
  ('3VC24CS094', 'P Y RAMEEJA BEGUM', 'B', 102),
  ('3VC24CS101', 'R NANDANA GOUDA', 'B', 103),
  ('3VC24CS102', 'RACHANA S GHATGE', 'B', 104),
  ('3VC24CS103', 'RADHIKA S KALAKAPUR', 'B', 105),
  ('3VC24CS104', 'RAJESH B', 'B', 106),
  ('3VC24CS105', 'RAKSHITHA V', 'B', 107),
  ('3VC24CS106', 'RANJEETA VEERABADRAPPA BORANNAVAR', 'B', 108),
  ('3VC24CS113', 'S SUMANTH', 'B', 109),
  ('3VC24CS114', 'SAGAR B N', 'B', 110),
  ('3VC24CS115', 'SAGAR PATIL S', 'B', 111),
  ('3VC24CS118', 'SANJANA G M', 'B', 112),
  ('3VC24CS119', 'SANJANA J G', 'B', 113),
  ('3VC24CS121', 'SANJANA M T', 'B', 114),
  ('3VC24CS126', 'SHARANABASAVA', 'B', 115),
  ('3VC24CS134', 'SUDHARSHAN A G', 'B', 116),
  ('3VC24CS011', 'AMBIKA', 'C', 117),
  ('3VC24CS024', 'BHARATH C S', 'C', 118),
  ('3VC24CS041', 'G MANJU PRIYA', 'C', 119),
  ('3VC24CS051', 'K B PRAKASH', 'C', 120),
  ('3VC24CS067', 'KISHOR KUMAR S P', 'C', 121),
  ('3VC24CS075', 'MAHIMA SHARON', 'C', 122),
  ('3VC24CS077', 'MAMATHA', 'C', 123),
  ('3VC24CS084', 'MOHAMMED BARIDH', 'C', 124),
  ('3VC24CS090', 'NANDINI J T', 'C', 125),
  ('3VC24CS111', 'RUCHITA YADAV M', 'C', 126),
  ('3VC24CS117', 'SANJANA', 'C', 127),
  ('3VC24CS123', 'SHAILAJA PRASHANT KUMAR PATTANASHETTAR', 'C', 128),
  ('3VC24CS124', 'SHALAM MOHAMMED AFSAL', 'C', 129),
  ('3VC24CS125', 'SHARANA BASAVARAJ', 'C', 130),
  ('3VC24CS127', 'SIDDHARTH PARAMESH CHIKKALLI', 'C', 131),
  ('3VC24CS129', 'SONU Y', 'C', 132),
  ('3VC24CS130', 'SOWJANYA U', 'C', 133),
  ('3VC24CS131', 'SREEKUMAR KOLACHALAM', 'C', 134),
  ('3VC24CS132', 'SRUJANA', 'C', 135),
  ('3VC24CS133', 'SUBHASAGOUDA SHANKARGOUDA KARAKANAGOUDRA', 'C', 136),
  ('3VC24CS135', 'SUMANTH GODINAL', 'C', 137),
  ('3VC24CS136', 'SYED FAYAZ', 'C', 138),
  ('3VC24CS140', 'T SARIKA', 'C', 139),
  ('3VC24CS141', 'T SRAVANTHI', 'C', 140),
  ('3VC24CS142', 'TEHSEEN RAHIM', 'C', 141),
  ('3VC24CS143', 'TEJUSHSREE H', 'C', 142),
  ('3VC24CS144', 'V NAGAPHANENDRA', 'C', 143),
  ('3VC24CS145', 'V RASHMI', 'C', 144),
  ('3VC24CS146', 'V VAISHALI', 'C', 145),
  ('3VC24CS148', 'VEERESH MUGALI', 'C', 146),
  ('3VC24CS149', 'VINAY REDDY B', 'C', 147),
  ('3VC24CS150', 'VINUTHA TANGI', 'C', 148),
  ('3VC24CS151', 'YASHWITHA', 'C', 149)
  )
  INSERT INTO public.students (usn, full_name, department_id, admission_year, academic_batch, current_semester, section_id, academic_year_id, academic_status, is_demo)
  SELECT
    r.usn,
    r.full_name,
    v_dept_id,
    2024,
    '2024–25',
    4,
    sec.id,
    v_ay_id,
    'active',
    false
  FROM raw_stu r
  JOIN public.sections sec ON sec.department_id = v_dept_id AND sec.name = r.sec_name
  ON CONFLICT (usn) DO UPDATE SET current_semester = 4;

  -- Generate synthetic Semesters 1–4 subject records (is_demo = true)
  INSERT INTO public.student_subject_records (
    student_id, academic_year_id, semester_id, section_id, subject_id,
    classes_conducted, classes_attended, classes_absent, attendance_percentage,
    internal_marks, assignment_marks, external_marks, total_marks,
    result_status, is_backlog, is_approved, is_demo, demo_batch_id
  )
  SELECT
    st.id,
    v_ay_id,
    sem.id,
    st.section_id,
    sub.id,
    40,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END,
    40 - CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END,
    ROUND(((CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END)::numeric / 40) * 100, 2),
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 20 WHEN (hashtext(st.usn) % 3) = 0 THEN 33 ELSE 44 END,
    0,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 16 WHEN (hashtext(st.usn) % 3) = 0 THEN 31 ELSE 43 END,
    (CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 20 WHEN (hashtext(st.usn) % 3) = 0 THEN 33 ELSE 44 END)
      + (CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 16 WHEN (hashtext(st.usn) % 3) = 0 THEN 31 ELSE 43 END),
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 'fail' ELSE 'pass' END,
    ((hashtext(st.usn) % 5) = 0),
    true,
    true,
    v_batch_id
  FROM public.students st
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number BETWEEN 1 AND 4
  JOIN public.subjects sub ON sub.semester_id = sem.id AND sub.subject_code LIKE 'DEMO%'
  WHERE st.department_id = v_dept_id
  ON CONFLICT (student_id, subject_id, semester_id, academic_year_id, is_demo) DO NOTHING;

  -- Generate synthetic Semesters 1–4 academic summaries (is_demo = true)
  INSERT INTO public.student_academic_records (
    student_id, academic_year_id, semester_id, section_id,
    sgpa, cgpa, avg_attendance, backlog_count,
    total_credits_registered, total_credits_earned,
    is_approved, is_demo, demo_batch_id
  )
  SELECT
    st.id,
    v_ay_id,
    sem.id,
    st.section_id,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 5.40 WHEN (hashtext(st.usn) % 3) = 0 THEN 7.35 ELSE 8.85 END,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 5.55 WHEN (hashtext(st.usn) % 3) = 0 THEN 7.40 ELSE 8.90 END,
    ROUND(((CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END)::numeric / 40) * 100, 2),
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 2 ELSE 0 END,
    8,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 4 ELSE 8 END,
    true,
    true,
    v_batch_id
  FROM public.students st
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number BETWEEN 1 AND 4
  WHERE st.department_id = v_dept_id
  ON CONFLICT (student_id, semester_id, academic_year_id, is_demo) DO NOTHING;

  -- Generate synthetic Risk Predictions for Sem 4 (is_demo = true)
  INSERT INTO public.performance_predictions (
    student_id, academic_year_id, semester_id,
    performance_category, risk_level, risk_score,
    reasons, indicators, recommended_intervention,
    is_demo, demo_batch_id
  )
  SELECT
    st.id,
    v_ay_id,
    sem.id,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 'At Risk' WHEN (hashtext(st.usn) % 3) = 0 THEN 'Good' ELSE 'Excellent' END,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 'High Risk' WHEN (hashtext(st.usn) % 3) = 0 THEN 'Medium Risk' ELSE 'Low Risk' END,
    CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 75 WHEN (hashtext(st.usn) % 3) = 0 THEN 35 ELSE 0 END,
    CASE WHEN (hashtext(st.usn) % 5) = 0
      THEN '["Critical attendance (65% < 65%).", "2 active backlog(s) recorded."]'::jsonb
      ELSE '["Meets configured institutional thresholds."]'::jsonb
    END,
    jsonb_build_object(
      'sgpa', CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 5.40 WHEN (hashtext(st.usn) % 3) = 0 THEN 7.35 ELSE 8.85 END,
      'avg_attendance', ROUND(((CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 26 WHEN (hashtext(st.usn) % 3) = 0 THEN 32 ELSE 37 END)::numeric / 40) * 100, 2),
      'backlog_count', CASE WHEN (hashtext(st.usn) % 5) = 0 THEN 2 ELSE 0 END
    ),
    CASE WHEN (hashtext(st.usn) % 5) = 0
      THEN 'Schedule immediate faculty counselling and remedial classes.'
      ELSE 'Continue regular academic monitoring.'
    END,
    true,
    v_batch_id
  FROM public.students st
  JOIN public.semesters sem ON sem.department_id = v_dept_id AND sem.semester_number = 4
  WHERE st.department_id = v_dept_id
  ON CONFLICT (student_id, semester_id, academic_year_id, is_demo) DO NOTHING;
END $$;
