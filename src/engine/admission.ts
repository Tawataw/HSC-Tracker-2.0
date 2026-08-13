import { GroupType, OverallResult, SubjectResult, EligibilityResult } from '../types';

export interface AdmissionParams {
  group: GroupType;
  sscGpa: number;
  hscOverallResult: OverallResult;
  hscSubjectResults: SubjectResult[];
  sscSubjectGpas?: Record<string, number>;
}

interface RouteCondition {
  passed: boolean;
  en: string;
  bn: string;
}

interface UniversityRoute {
  id: string;
  university: string;
  unit: string;
  category: string;
  examInfoEn?: string;
  examInfoBn?: string;
  evaluate: (params: AdmissionParams) => RouteCondition[];
}

const helpers = {
  group: (required: GroupType | 'ALL', user: GroupType): RouteCondition => {
    if (required === 'ALL') return { passed: true, en: 'Any academic group allowed', bn: 'যেকোনো বিভাগ গ্রহণযোগ্য' };
    const gNameEn = required === 'SCIENCE' ? 'Science' : required === 'COMMERCE' ? 'Commerce' : 'Humanities/Arts';
    const gNameBn = required === 'SCIENCE' ? 'বিজ্ঞান' : required === 'COMMERCE' ? 'বাণিজ্য' : 'মানবিক';
    return {
      passed: required === user,
      en: required === user ? `${gNameEn} group satisfied` : `${gNameEn} group required`,
      bn: required === user ? `${gNameBn} বিভাগ শর্ত পূরণ হয়েছে` : `${gNameBn} বিভাগ প্রয়োজন`
    };
  },
  totalGpa: (min: number, total: number): RouteCondition => ({
    passed: total >= min,
    en: `Total SSC+HSC GPA requirement (Min ${min.toFixed(2)}, Your: ${total.toFixed(2)})`,
    bn: `মোট SSC+HSC জিপিএ শর্ত (ন্যূনতম ${min.toFixed(2)}, আপনার: ${total.toFixed(2)})`
  }),
  indivGpa: (min: number, ssc: number, hsc: number): RouteCondition => ({
    passed: ssc >= min && hsc >= min,
    en: `Individual GPA requirement (Min ${min.toFixed(2)} each, Your SSC: ${ssc.toFixed(2)}, HSC: ${hsc.toFixed(2)})`,
    bn: `আলাদাভাবে জিপিএ শর্ত (ন্যূনতম ${min.toFixed(2)} করে, আপনার SSC: ${ssc.toFixed(2)}, HSC: ${hsc.toFixed(2)})`
  }),
  subjectGpa: (subjId: string, subjNameEn: string, subjNameBn: string, min: number, results: SubjectResult[]): RouteCondition => {
    const sub = results.find(s => s.id === subjId);
    const gpa = sub ? sub.gpa : 0;
    return {
      passed: gpa >= min,
      en: `${subjNameEn} GPA requirement (Min ${min.toFixed(2)}, Your: ${gpa.toFixed(2)})`,
      bn: `${subjNameBn} জিপিএ শর্ত (ন্যূনতম ${min.toFixed(2)}, আপনার: ${gpa.toFixed(2)})`
    };
  },
  unspecified: (): RouteCondition => ({
    passed: true,
    en: 'Specific requirement not specified in supplied dataset',
    bn: 'প্রদত্ত তথ্যে সুনির্দিষ্ট শর্ত উল্লেখ নেই'
  })
};

export const UNIVERSITY_DATABASE: UniversityRoute[] = [
  // MEDICAL & DENTAL
  ...['Medical Colleges (MBBS)', 'Dental Colleges (BDS)', 'AFMC', 'AMC (Army Medical Colleges)', 'Navy Medical College'].map((name, i) => ({
    id: `med_${i}`,
    university: name,
    unit: 'National Merit',
    category: 'Medical & Dental',
    evaluate: (p: AdmissionParams) => [
      helpers.group('SCIENCE', p.group),
      helpers.totalGpa(8.50, p.sscGpa + p.hscOverallResult.finalGpa),
      helpers.subjectGpa('biology', 'Biology', 'জীববিজ্ঞান', 3.50, p.hscSubjectResults)
    ]
  })),

  // ENGINEERING / TECHNOLOGY
  {
    id: 'eng_buet',
    university: 'BUET',
    unit: 'Engineering',
    category: 'Engineering',
    examInfoEn: 'Written Exam (600 Marks) - Higher Math, Physics, Chemistry',
    examInfoBn: 'লিখিত পরীক্ষা (৬০০ নম্বর) - উচ্চতর গণিত, পদার্থবিজ্ঞান, রসায়ন',
    evaluate: (p: AdmissionParams) => [
      helpers.group('SCIENCE', p.group),
      helpers.totalGpa(9.00, p.sscGpa + p.hscOverallResult.finalGpa), // Generic high requirement
      helpers.subjectGpa('higher_math', 'Higher Math', 'উচ্চতর গণিত', 5.0, p.hscSubjectResults),
      helpers.subjectGpa('physics', 'Physics', 'পদার্থবিজ্ঞান', 5.0, p.hscSubjectResults),
      helpers.subjectGpa('chemistry', 'Chemistry', 'রসায়ন', 5.0, p.hscSubjectResults),
    ]
  },
  {
    id: 'eng_ruet',
    university: 'RUET',
    unit: 'Engineering',
    category: 'Engineering',
    evaluate: (p: AdmissionParams) => {
      const hm = p.hscSubjectResults.find(s => s.id === 'higher_math')?.gpa || 0;
      const ph = p.hscSubjectResults.find(s => s.id === 'physics')?.gpa || 0;
      const ch = p.hscSubjectResults.find(s => s.id === 'chemistry')?.gpa || 0;
      const sum = hm + ph + ch;
      return [
        helpers.group('SCIENCE', p.group),
        helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa),
        {
          passed: sum >= 14.0,
          en: `Math+Phy+Chem GPA sum (Min 14.00, Your: ${sum.toFixed(2)})`,
          bn: `গণিত+পদার্থ+রসায়ন জিপিএ যোগফল (ন্যূনতম ১৪.০০, আপনার: ${sum.toFixed(2)})`
        }
      ];
    }
  },
  ...['KUET', 'CUET', 'BUTEX', 'IUT', 'MIST'].map((name, i) => ({
    id: `eng_${name.toLowerCase()}`,
    university: name,
    unit: 'Engineering',
    category: 'Engineering',
    evaluate: (p: AdmissionParams) => [
      helpers.group('SCIENCE', p.group),
      helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa),
      helpers.unspecified()
    ]
  })),

  // SCIENCE & TECHNOLOGY / PUBLIC UNIVERSITIES
  {
    id: 'sust_a',
    university: 'SUST',
    unit: 'A Unit',
    category: 'Science & Technology',
    evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)]
  },
  {
    id: 'sust_b',
    university: 'SUST',
    unit: 'B Unit',
    category: 'Science & Technology',
    evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.00, p.sscGpa + p.hscOverallResult.finalGpa)]
  },
  
  {
    id: 'du_a',
    university: 'Dhaka University (DU)',
    unit: 'A Unit',
    category: 'Public Universities',
    evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa), helpers.indivGpa(3.50, p.sscGpa, p.hscOverallResult.finalGpa)]
  },
  {
    id: 'du_b',
    university: 'Dhaka University (DU)',
    unit: 'B Unit',
    category: 'Public Universities',
    evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa), helpers.indivGpa(3.00, p.sscGpa, p.hscOverallResult.finalGpa)]
  },
  {
    id: 'du_c',
    university: 'Dhaka University (DU)',
    unit: 'C Unit',
    category: 'Public Universities',
    evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa), helpers.indivGpa(3.00, p.sscGpa, p.hscOverallResult.finalGpa)]
  },

  { id: 'ju_a', university: 'Jahangirnagar University (JU)', unit: 'A Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'ju_b', university: 'Jahangirnagar University (JU)', unit: 'B Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'ju_c', university: 'Jahangirnagar University (JU)', unit: 'C Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'ju_c1', university: 'Jahangirnagar University (JU)', unit: 'C1 Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'ju_d', university: 'Jahangirnagar University (JU)', unit: 'D Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },

  { id: 'jnu_a', university: 'Jagannath University (JnU)', unit: 'A Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'jnu_b', university: 'Jagannath University (JnU)', unit: 'B Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'jnu_d', university: 'Jagannath University (JnU)', unit: 'D Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },

  { id: 'ru_a', university: 'Rajshahi University (RU)', unit: 'A Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'ru_c', university: 'Rajshahi University (RU)', unit: 'C Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },

  { id: 'cu_a', university: 'Chittagong University (CU)', unit: 'A Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'cu_b', university: 'Chittagong University (CU)', unit: 'B Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'cu_d', university: 'Chittagong University (CU)', unit: 'D Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },
  
  { id: 'ku_a', university: 'Khulna University (KU)', unit: 'A Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'ku_b', university: 'Khulna University (KU)', unit: 'B Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'ku_c', university: 'Khulna University (KU)', unit: 'C Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },

  { id: 'cou_a', university: 'Comilla University (CoU)', unit: 'A Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'cou_b', university: 'Comilla University (CoU)', unit: 'B Unit', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.00, p.sscGpa + p.hscOverallResult.finalGpa)] },

  { id: 'hstu_a', university: 'HSTU', unit: 'A Unit', category: 'Science & Technology', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'hstu_b', university: 'HSTU', unit: 'B Unit', category: 'Science & Technology', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'hstu_d', university: 'HSTU', unit: 'D Unit', category: 'Science & Technology', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.00, p.sscGpa + p.hscOverallResult.finalGpa)] },

  { id: 'bup_fst', university: 'BUP', unit: 'FST', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.00, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'bup_fass', university: 'BUP', unit: 'FASS', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },
  { id: 'bup_fsss', university: 'BUP', unit: 'FSSS', category: 'Public Universities', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.50, p.sscGpa + p.hscOverallResult.finalGpa)] },

  // GST CLUSTER
  { id: 'gst_a', university: 'GST Cluster', unit: 'A Unit', category: 'GST Cluster', evaluate: (p: AdmissionParams) => [helpers.group('SCIENCE', p.group), helpers.totalGpa(8.0, p.sscGpa + p.hscOverallResult.finalGpa), helpers.indivGpa(3.5, p.sscGpa, p.hscOverallResult.finalGpa)] },
  { id: 'gst_b', university: 'GST Cluster', unit: 'B Unit', category: 'GST Cluster', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.0, p.sscGpa + p.hscOverallResult.finalGpa), helpers.indivGpa(3.0, p.sscGpa, p.hscOverallResult.finalGpa)] },
  { id: 'gst_c', university: 'GST Cluster', unit: 'C Unit', category: 'GST Cluster', evaluate: (p: AdmissionParams) => [helpers.group('ALL', p.group), helpers.totalGpa(7.5, p.sscGpa + p.hscOverallResult.finalGpa), helpers.indivGpa(3.0, p.sscGpa, p.hscOverallResult.finalGpa)] },

  // AGRICULTURE CLUSTER
  { id: 'agri_cluster', university: 'Agriculture Cluster', unit: 'General', category: 'Agriculture Cluster', evaluate: (p: AdmissionParams) => [
    helpers.group('SCIENCE', p.group), 
    helpers.totalGpa(8.0, p.sscGpa + p.hscOverallResult.finalGpa), 
    helpers.indivGpa(3.5, p.sscGpa, p.hscOverallResult.finalGpa),
    helpers.subjectGpa('biology', 'Biology', 'জীববিজ্ঞান', 3.0, p.hscSubjectResults),
    helpers.subjectGpa('chemistry', 'Chemistry', 'রসায়ন', 3.0, p.hscSubjectResults),
    helpers.subjectGpa('physics', 'Physics', 'পদার্থবিজ্ঞান', 3.0, p.hscSubjectResults),
    helpers.subjectGpa('higher_math', 'Mathematics', 'উচ্চতর গণিত', 3.0, p.hscSubjectResults)
  ] }
];

export function checkAdmissionEligibility(params: AdmissionParams): EligibilityResult[] {
  const results: EligibilityResult[] = [];
  
  for (const route of UNIVERSITY_DATABASE) {
    const conditions = route.evaluate(params);
    const isEligible = conditions.every(c => c.passed);
    
    results.push({
      university: route.university,
      unit: route.unit,
      category: route.category,
      isEligible,
      reasons: conditions.map(c => ({
        passed: c.passed,
        textEn: c.en,
        textBn: c.bn
      })),
      examInfo: route.examInfoEn && route.examInfoBn 
        ? { textEn: route.examInfoEn, textBn: route.examInfoBn }
        : undefined
    });
  }

  // Development validation check exactly as requested
  if (results.length !== UNIVERSITY_DATABASE.length) {
    console.warn('WARNING: University eligibility database and analysis result count do not match.', {
      dbCount: UNIVERSITY_DATABASE.length,
      resultCount: results.length
    });
  }

  return results;
}
