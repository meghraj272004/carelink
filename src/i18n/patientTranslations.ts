export type PatientLanguageCode =
  | 'en'
  | 'hi'
  | 'te'
  | 'ta'
  | 'kn'
  | 'mr'
  | 'bn'
  | 'ml'
  | 'gu'
  | 'es';

export interface PatientLanguageOption {
  code: PatientLanguageCode;
  nativeLabel: string;
  englishLabel: string;
}

export const PATIENT_LANGUAGE_STORAGE_KEY = 'carelink_patient_lang';

export const PATIENT_LANGUAGES: PatientLanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishLabel: 'English' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishLabel: 'Hindi' },
  { code: 'te', nativeLabel: 'తెలుగు', englishLabel: 'Telugu' },
  { code: 'ta', nativeLabel: 'தமிழ்', englishLabel: 'Tamil' },
  { code: 'kn', nativeLabel: 'ಕನ್ನಡ', englishLabel: 'Kannada' },
  { code: 'mr', nativeLabel: 'मराठी', englishLabel: 'Marathi' },
  { code: 'bn', nativeLabel: 'বাংলা', englishLabel: 'Bengali' },
  { code: 'ml', nativeLabel: 'മലയാളം', englishLabel: 'Malayalam' },
  { code: 'gu', nativeLabel: 'ગુજરાતી', englishLabel: 'Gujarati' },
  { code: 'es', nativeLabel: 'Español', englishLabel: 'Spanish' },
];

export interface PatientCopy {
  portalTitle: string;
  languageLabel: string;
  switchRole: string;
  exitWebsite: string;
  demoWorkspace: string;
  welcomePrefix: string;
  welcomeSubtitle: string;
  quickActions: string;
  tabs: {
    overview: string;
    findHospitals: string;
    book: string;
    appointments: string;
    queue: string;
    records: string;
    labs: string;
    billing: string;
    services: string;
    family: string;
    notifications: string;
  };
  kpi: {
    liveQueueToken: string;
    none: string;
    aheadSuffix: string;
    minLabel: string;
    noActiveWait: string;
    appointments: string;
    activeUpcoming: string;
    verifiedLabs: string;
    signedByVerifier: string;
    pendingInvoices: string;
    demoBilling: string;
  };
  overview: {
    nextVisits: string;
    bookNew: string;
    noVisitsYet: string;
    activeFacilities: string;
    openServices: string;
    noFacilitiesYet: string;
  };
  findHospitals: {
    title: string;
    subtitle: string;
    searchPlaceholder: string;
    searchButton: string;
    nearMe: string;
    popularCities: string;
    filters: string;
    openNow: string;
    anyRating: string;
    sortRelevance: string;
    sortRating: string;
    sortReviews: string;
    directions: string;
    website: string;
    operational: string;
    reviews: string;
    noResults: string;
    noResultsHint: string;
    emergencyNote: string;
    poweredBy: string;
  };
  book: {
    title: string;
    subtitle: string;
    hospital: string;
    branch: string;
    doctor: string;
    patientProfile: string;
    preferredDate: string;
    paymentOption: string;
    payAtHospital: string;
    payUpiDemo: string;
    availableSlots: string;
    booked: string;
    reasonLabel: string;
    reasonPlaceholder: string;
    feeLabel: string;
    confirmButton: string;
    reasonRequired: string;
    bookedSuccess: string;
  };
  appointments: {
    title: string;
    bookButton: string;
    cancel: string;
    cancelledToast: string;
  };
  queue: {
    activeToken: string;
    statusLabel: string;
    currentServing: string;
    ready: string;
    peopleAhead: string;
    estimatedWait: string;
    lastUpdated: string;
    empty: string;
    triageNote: string;
  };
  records: {
    title: string;
    findings: string;
    prescriptionAdvice: string;
  };
  labs: {
    title: string;
    subtitle: string;
    empty: string;
    approved: string;
    result: string;
    ref: string;
    verifiedBy: string;
    flagged: string;
    normal: string;
  };
  billing: {
    notice: string;
    invoice: string;
    description: string;
    amount: string;
    status: string;
    action: string;
    payTestUpi: string;
    verifying: string;
    requestRefund: string;
    paidToast: string;
    refundToast: string;
  };
  services: {
    wheelchair: string;
    food: string;
    parking: string;
    accommodation: string;
    charging: string;
    wheelchairTitle: string;
    pickupPlaceholder: string;
    destPlaceholder: string;
    requestAttendant: string;
    wheelchairToast: string;
    foodTitle: string;
    foodSubtitle: string;
    order: string;
    foodToast: string;
    parkingTitle: string;
    vehiclePlaceholder: string;
    reserveSlot: string;
    parkingToast: string;
    roomTitle: string;
    roomSubtitle: string;
    submitRoom: string;
    roomToast: string;
    chargingTitle: string;
    reserveCharging: string;
    chargingToast: string;
  };
  family: {
    title: string;
    addTitle: string;
    fullName: string;
    dob: string;
    blood: string;
    allergies: string;
    createProfile: string;
    createdToast: string;
  };
  notifications: {
    title: string;
    markRead: string;
  };
}

const EN_COPY: PatientCopy = {
  portalTitle: 'Patient Portal',
  languageLabel: 'Language',
  switchRole: 'Switch Role / Demo',
  exitWebsite: 'Exit to Website',
  demoWorkspace: 'Demo workspace',
  welcomePrefix: 'Welcome back',
  welcomeSubtitle: 'Manage visits, track your live queue, view verified reports, and find hospitals in any city.',
  quickActions: 'Quick actions',
  tabs: {
    overview: 'Overview',
    findHospitals: 'Find Hospitals',
    book: 'Book Appointment',
    appointments: 'My Appointments',
    queue: 'Live Queue',
    records: 'Medical Records',
    labs: 'Lab Reports',
    billing: 'Payments & Invoices',
    services: 'Hospital Services',
    family: 'My Family',
    notifications: 'Notifications',
  },
  kpi: {
    liveQueueToken: 'Live Queue Token',
    none: 'None',
    aheadSuffix: 'ahead',
    minLabel: 'min',
    noActiveWait: 'No active wait',
    appointments: 'Appointments',
    activeUpcoming: 'Active & upcoming',
    verifiedLabs: 'Verified Lab Reports',
    signedByVerifier: 'Signed off by verifier',
    pendingInvoices: 'Pending Invoices',
    demoBilling: 'Demo test-mode billing',
  },
  overview: {
    nextVisits: 'Next Scheduled Visits',
    bookNew: 'Book New',
    noVisitsYet: 'No appointments scheduled yet.',
    activeFacilities: 'Active Facility Requests',
    openServices: 'Open Services',
    noFacilitiesYet: 'No active facility requests.',
  },
  findHospitals: {
    title: 'Find Hospitals in Any City',
    subtitle: 'Search live hospital locations, ratings, phone numbers, and directions worldwide.',
    searchPlaceholder: 'Type any city (e.g., Pune, Kochi, Jaipur, London)...',
    searchButton: 'Find Hospitals',
    nearMe: 'Near Me',
    popularCities: 'Popular cities:',
    filters: 'Filters:',
    openNow: 'Open now',
    anyRating: 'Any rating',
    sortRelevance: 'Sort: Relevance',
    sortRating: 'Sort: Highest rated',
    sortReviews: 'Sort: Most reviewed',
    directions: 'Directions',
    website: 'Website',
    operational: 'Operational',
    reviews: 'reviews',
    noResults: 'No hospitals matched your filters',
    noResultsHint: 'Try widening your rating filter or searching another city name.',
    emergencyNote: 'For medical emergencies, dial local emergency services (108 / 112 / 911) immediately.',
    poweredBy: 'Live hospital data powered by Google Maps Platform',
  },
  book: {
    title: 'Book an Appointment',
    subtitle: 'Double-booking validation runs automatically before issuing your appointment receipt and queue token.',
    hospital: 'Hospital',
    branch: 'Branch',
    doctor: 'Doctor / Specialist',
    patientProfile: 'Patient Profile',
    preferredDate: 'Preferred Date',
    paymentOption: 'Payment Option',
    payAtHospital: 'Pay at Hospital Desk',
    payUpiDemo: 'UPI (Demo Test Mode)',
    availableSlots: 'Available Time Slots',
    booked: '(Booked)',
    reasonLabel: 'Reason for Visit',
    reasonPlaceholder: 'Briefly describe symptoms or follow-up reason...',
    feeLabel: 'Consultation fee:',
    confirmButton: 'Confirm Booking',
    reasonRequired: 'Please enter a brief reason for your visit.',
    bookedSuccess: 'Appointment confirmed. Virtual queue token generated:',
  },
  appointments: {
    title: 'My Appointments',
    bookButton: 'Book Appointment',
    cancel: 'Cancel',
    cancelledToast: 'Appointment cancelled:',
  },
  queue: {
    activeToken: 'Your Active Token',
    statusLabel: 'Status:',
    currentServing: 'Current Serving',
    ready: 'Ready',
    peopleAhead: 'People Ahead',
    estimatedWait: 'Estimated Wait',
    lastUpdated: 'Last updated',
    empty: 'You have no active queue token right now. Book an appointment to receive a virtual token.',
    triageNote: 'Note: Wait times are live estimates based on current consultation pace. Emergency triage always takes priority.',
  },
  records: {
    title: 'Medical Records & Prescriptions',
    findings: 'Findings:',
    prescriptionAdvice: 'Prescription & Advice',
  },
  labs: {
    title: 'Verified Lab Reports',
    subtitle: 'Only reports reviewed and digitally signed by an authorized Lab Report Verifier appear here.',
    empty: 'No approved laboratory reports are available yet.',
    approved: 'Approved',
    result: 'Result:',
    ref: 'Ref:',
    verifiedBy: 'Verified by',
    flagged: 'Flagged — discuss with doctor',
    normal: 'Within Reference Range',
  },
  billing: {
    notice: 'Payments run through server-side verification in clearly labeled Razorpay demo test mode. No card details are stored.',
    invoice: 'Invoice',
    description: 'Description',
    amount: 'Amount',
    status: 'Status',
    action: 'Action',
    payTestUpi: 'Pay (Test UPI)',
    verifying: 'Verifying...',
    requestRefund: 'Request Refund',
    paidToast: 'Invoice verified via demo test mode:',
    refundToast: 'Refund request submitted:',
  },
  services: {
    wheelchair: 'Wheelchair',
    food: 'Food Services',
    parking: 'Parking',
    accommodation: 'Guest Rooms',
    charging: 'Charging Bays',
    wheelchairTitle: 'Request Wheelchair Assistance',
    pickupPlaceholder: 'Pickup location',
    destPlaceholder: 'Destination wing',
    requestAttendant: 'Request Attendant (Complimentary)',
    wheelchairToast: 'Wheelchair request submitted. Facility staff will assign an attendant.',
    foodTitle: 'Dietary Cafeteria Menu',
    foodSubtitle: 'Always follow clinician-prescribed dietary restrictions.',
    order: 'Order',
    foodToast: 'Food order placed:',
    parkingTitle: 'Reserve Hospital Parking',
    vehiclePlaceholder: 'Vehicle registration (e.g., KA 01 MJ 4429)',
    reserveSlot: 'Reserve Slot (₹120 + GST)',
    parkingToast: 'Parking pass generated.',
    roomTitle: 'Request Family Guest Room',
    roomSubtitle: 'Accommodation requests are confirmed by the hospital guest desk.',
    submitRoom: 'Submit Reservation Request',
    roomToast: 'Accommodation request submitted.',
    chargingTitle: 'Reserve Charging Bay',
    reserveCharging: 'Reserve 60-Min Slot',
    chargingToast: 'Charging bay reserved for 60 minutes.',
  },
  family: {
    title: 'Authorized Family Profiles',
    addTitle: 'Add Family Member',
    fullName: 'Full name',
    dob: 'DOB',
    blood: 'Blood',
    allergies: 'Allergies',
    createProfile: 'Create Independent Profile',
    createdToast: 'Family member profile created with an independent MRN.',
  },
  notifications: {
    title: 'Notifications',
    markRead: 'Mark read',
  },
};

type PartialPatientCopy = {
  [K in keyof PatientCopy]?: PatientCopy[K] extends object
    ? Partial<PatientCopy[K]>
    : PatientCopy[K];
};

const TRANSLATION_OVERRIDES: Record<PatientLanguageCode, PartialPatientCopy> = {
  en: {},
  hi: {
    portalTitle: 'रोगी पोर्टल',
    languageLabel: 'भाषा',
    switchRole: 'भूमिका बदलें / डेमो',
    exitWebsite: 'वेबसाइट पर लौटें',
    demoWorkspace: 'डेमो कार्यक्षेत्र',
    welcomePrefix: 'वापसी पर स्वागत है',
    welcomeSubtitle: 'अपॉइंटमेंट बुक करें, लाइव कतार ट्रैक करें, सत्यापित रिपोर्ट देखें और किसी भी शहर के अस्पताल खोजें।',
    quickActions: 'त्वरित कार्य',
    tabs: {
      overview: 'अवलोकन',
      findHospitals: 'अस्पताल खोजें',
      book: 'अपॉइंटमेंट बुक करें',
      appointments: 'मेरे अपॉइंटमेंट',
      queue: 'लाइव कतार',
      records: 'मेडिकल रिकॉर्ड',
      labs: 'लैब रिपोर्ट',
      billing: 'भुगतान और बिल',
      services: 'अस्पताल सेवाएँ',
      family: 'मेरा परिवार',
      notifications: 'सूचनाएँ',
    },
    kpi: {
      liveQueueToken: 'लाइव कतार टोकन',
      none: 'कोई नहीं',
      aheadSuffix: 'आगे',
      minLabel: 'मिनट',
      noActiveWait: 'कोई प्रतीक्षा नहीं',
      appointments: 'अपॉइंटमेंट',
      activeUpcoming: 'सक्रिय और आगामी',
      verifiedLabs: 'सत्यापित लैब रिपोर्ट',
      signedByVerifier: 'सत्यापनकर्ता द्वारा स्वीकृत',
      pendingInvoices: 'लंबित बिल',
      demoBilling: 'डेमो परीक्षण बिलिंग',
    },
    overview: {
      nextVisits: 'आगामी निर्धारित भेंट',
      bookNew: 'नया बुक करें',
      noVisitsYet: 'अभी कोई अपॉइंटमेंट निर्धारित नहीं है।',
      activeFacilities: 'सक्रिय सुविधा अनुरोध',
      openServices: 'सेवाएँ खोलें',
      noFacilitiesYet: 'कोई सक्रिय सुविधा अनुरोध नहीं।',
    },
    findHospitals: {
      title: 'किसी भी शहर में अस्पताल खोजें',
      subtitle: 'दुनिया भर के अस्पतालों के लाइव रेटिंग, फ़ोन नंबर और दिशा-निर्देश देखें।',
      searchPlaceholder: 'कोई भी शहर लिखें (जैसे पुणे, जयपुर, दिल्ली)...',
      searchButton: 'अस्पताल खोजें',
      nearMe: 'मेरे पास',
      popularCities: 'प्रमुख शहर:',
      filters: 'फ़िल्टर:',
      openNow: 'अभी खुला है',
      anyRating: 'कोई भी रेटिंग',
      sortRelevance: 'क्रम: प्रासंगिकता',
      sortRating: 'क्रम: उच्चतम रेटिंग',
      sortReviews: 'क्रम: सर्वाधिक समीक्षाएँ',
      directions: 'रास्ता देखें',
      website: 'वेबसाइट',
      operational: 'संचालित',
      reviews: 'समीक्षाएँ',
      noResults: 'आपके फ़िल्टर से कोई अस्पताल नहीं मिला',
      noResultsHint: 'रेटिंग फ़िल्टर बदलें या किसी अन्य शहर का नाम खोजें।',
      emergencyNote: 'आपात स्थिति में तुरंत 108 / 112 / 911 पर कॉल करें।',
      poweredBy: 'Google Maps Platform द्वारा लाइव अस्पताल डेटा',
    },
    book: {
      title: 'अपॉइंटमेंट बुक करें',
      subtitle: 'टोकन जारी करने से पहले दोहरी बुकिंग की स्वतः जाँच की जाती है।',
      hospital: 'अस्पताल',
      branch: 'शाखा',
      doctor: 'डॉक्टर / विशेषज्ञ',
      patientProfile: 'रोगी प्रोफ़ाइल',
      preferredDate: 'पसंदीदा तारीख',
      paymentOption: 'भुगतान विकल्प',
      payAtHospital: 'अस्पताल काउंटर पर भुगतान',
      payUpiDemo: 'UPI (डेमो मोड)',
      availableSlots: 'उपलब्ध समय स्लॉट',
      booked: '(बुक)',
      reasonLabel: 'भेंट का कारण',
      reasonPlaceholder: 'लक्षण या फॉलो-अप का कारण संक्षेप में लिखें...',
      feeLabel: 'परामर्श शुल्क:',
      confirmButton: 'बुकिंग की पुष्टि करें',
      reasonRequired: 'कृपया भेंट का संक्षिप्त कारण दर्ज करें।',
      bookedSuccess: 'अपॉइंटमेंट पक्का हुआ। आपका कतार टोकन:',
    },
    appointments: {
      title: 'मेरे अपॉइंटमेंट',
      bookButton: 'अपॉइंटमेंट बुक करें',
      cancel: 'रद्द करें',
      cancelledToast: 'अपॉइंटमेंट रद्द किया गया:',
    },
    queue: {
      activeToken: 'आपका सक्रिय टोकन',
      statusLabel: 'स्थिति:',
      currentServing: 'वर्तमान में चल रहा',
      ready: 'तैयार',
      peopleAhead: 'आगे लोग',
      estimatedWait: 'अनुमानित समय',
      lastUpdated: 'अंतिम अपडेट',
      empty: 'अभी कोई सक्रिय टोकन नहीं है। टोकन पाने के लिए अपॉइंटमेंट बुक करें।',
      triageNote: 'नोट: प्रतीक्षा समय अनुमानित है। आपातकालीन मामलों को हमेशा प्राथमिकता दी जाती है।',
    },
    records: {
      title: 'मेडिकल रिकॉर्ड और पर्चे',
      findings: 'जाँच निष्कर्ष:',
      prescriptionAdvice: 'दवाइयाँ और सलाह',
    },
    labs: {
      title: 'सत्यापित लैब रिपोर्ट',
      subtitle: 'यहाँ केवल अधिकृत सत्यापनकर्ता द्वारा हस्ताक्षरित रिपोर्ट ही दिखाई जाती हैं।',
      empty: 'अभी कोई स्वीकृत लैब रिपोर्ट उपलब्ध नहीं है।',
      approved: 'स्वीकृत',
      result: 'परिणाम:',
      ref: 'सामान्य सीमा:',
      verifiedBy: 'सत्यापनकर्ता',
      flagged: 'ध्यान दें — डॉक्टर से सलाह लें',
      normal: 'सामान्य सीमा के भीतर',
    },
    billing: {
      notice: 'भुगतान डेमो परीक्षण मोड में सर्वर द्वारा सत्यापित होते हैं। कोई कार्ड विवरण सहेजा नहीं जाता।',
      invoice: 'बिल संख्या',
      description: 'विवरण',
      amount: 'राशि',
      status: 'स्थिति',
      action: 'कार्य',
      payTestUpi: 'भुगतान करें (डेमो UPI)',
      verifying: 'जाँच हो रही है...',
      requestRefund: 'रिफंड का अनुरोध करें',
      paidToast: 'बिल डेमो मोड में सत्यापित:',
      refundToast: 'रिफंड अनुरोध भेजा गया:',
    },
    services: {
      wheelchair: 'व्हीलचेयर',
      food: 'भोजन सेवा',
      parking: 'पार्किंग',
      accommodation: 'अतिथि कक्ष',
      charging: 'चार्जिंग पॉइंट',
      wheelchairTitle: 'व्हीलचेयर सहायता का अनुरोध करें',
      pickupPlaceholder: 'पिकअप स्थान',
      destPlaceholder: 'गंतव्य विभाग',
      requestAttendant: 'सहायक बुलाएँ (निःशुल्क)',
      wheelchairToast: 'व्हीलचेयर अनुरोध भेजा गया। सहायक नियुक्त किया जाएगा।',
      foodTitle: 'आहार कैंटीन मेनू',
      foodSubtitle: 'हमेशा डॉक्टर द्वारा बताए गए आहार नियमों का पालन करें।',
      order: 'ऑर्डर करें',
      foodToast: 'भोजन ऑर्डर किया गया:',
      parkingTitle: 'अस्पताल पार्किंग आरक्षित करें',
      vehiclePlaceholder: 'वाहन नंबर (जैसे MH 01 AB 1234)',
      reserveSlot: 'स्लॉट बुक करें (₹120 + GST)',
      parkingToast: 'पार्किंग पास तैयार हो गया।',
      roomTitle: 'पारिवारिक अतिथि कक्ष का अनुरोध करें',
      roomSubtitle: 'कक्ष उपलब्धता गेस्ट डेस्क द्वारा पुष्टि की जाती है।',
      submitRoom: 'आरक्षण अनुरोध भेजें',
      roomToast: 'अतिथि कक्ष अनुरोध भेजा गया।',
      chargingTitle: 'चार्जिंग स्लॉट बुक करें',
      reserveCharging: '60-मिनट स्लॉट बुक करें',
      chargingToast: 'चार्जिंग स्लॉट 60 मिनट के लिए आरक्षित हुआ।',
    },
    family: {
      title: 'अधिकृत परिवार प्रोफ़ाइल',
      addTitle: 'परिवार सदस्य जोड़ें',
      fullName: 'पूरा नाम',
      dob: 'जन्मतिथि',
      blood: 'रक्त समूह',
      allergies: 'एलर्जी',
      createProfile: 'नई स्वतंत्र प्रोफ़ाइल बनाएँ',
      createdToast: 'परिवार सदस्य की प्रोफ़ाइल बन गई।',
    },
    notifications: {
      title: 'सूचनाएँ',
      markRead: 'पढ़ा हुआ चिह्नित करें',
    },
  },
  te: {
    portalTitle: 'రోగి పోర్టల్',
    languageLabel: 'భాష',
    switchRole: 'పాత్ర మార్చండి / డెమో',
    exitWebsite: 'వెబ్‌సైట్‌కు వెళ్లండి',
    demoWorkspace: 'డెమో కార్యక్షేత్రం',
    welcomePrefix: 'మళ్ళీ స్వాగతం',
    welcomeSubtitle: 'అపాయింట్‌మెంట్లు బుక్ చేయండి, లైవ్ క్యూ ట్రాక్ చేయండి, ల్యాబ్ రిపోర్ట్‌లు చూడండి మరియు ఏ నగరంలోని ఆసుపత్రులైనా కనుగొనండి.',
    quickActions: 'త్వరిత చర్యలు',
    tabs: {
      overview: 'సారాంశం',
      findHospitals: 'ఆసుపత్రులు కనుగొనండి',
      book: 'అపాయింట్‌మెంట్ బుక్ చేయండి',
      appointments: 'నా అపాయింట్‌మెంట్లు',
      queue: 'లైవ్ క్యూ',
      records: 'వైద్య రికార్డులు',
      labs: 'ల్యాబ్ రిపోర్ట్‌లు',
      billing: 'చెల్లింపులు & బిల్లులు',
      services: 'ఆసుపత్రి సేవలు',
      family: 'నా కుటుంబం',
      notifications: 'నోటిఫికేషన్లు',
    },
    kpi: {
      liveQueueToken: 'లైవ్ క్యూ టోకెన్',
      none: 'లేవు',
      aheadSuffix: 'ముందున్నారు',
      minLabel: 'నిమి',
      noActiveWait: 'నిరీక్షణ లేదు',
      appointments: 'అపాయింట్‌మెంట్లు',
      activeUpcoming: 'సక్రియ & రాబోయేవి',
      verifiedLabs: 'ధృవీకరించిన రిపోర్ట్‌లు',
      signedByVerifier: 'వెరిఫైయర్ ఆమోదించారు',
      pendingInvoices: 'బాకీ బిల్లులు',
      demoBilling: 'డెమో టెస్ట్ బిల్లింగ్',
    },
    overview: {
      nextVisits: 'రాబోయే సందర్శనలు',
      bookNew: 'కొత్తది బుక్ చేయండి',
      noVisitsYet: 'ఇంకా అపాయింట్‌మెంట్లు లేవు.',
      activeFacilities: 'సౌకర్య అభ్యర్థనలు',
      openServices: 'సేవలు తెరవండి',
      noFacilitiesYet: 'సక్రియ అభ్యర్థనలు లేవు.',
    },
    findHospitals: {
      title: 'ఏ నగరంలోనైనా ఆసుపత్రులు కనుగొనండి',
      subtitle: 'ప్రపంచవ్యాప్తంగా ఆసుపత్రుల రేటింగ్‌లు, ఫోన్ నంబర్లు మరియు మార్గదర్శకాలతో వెతకండి.',
      searchPlaceholder: 'ఏదైనా నగరం నమోదు చేయండి (ఉదా. హైదరాబాద్, విజయవాడ)...',
      searchButton: 'ఆసుపత్రులు వెతకండి',
      nearMe: 'నా దగ్గర',
      popularCities: 'ప్రధాన నగరాలు:',
      filters: 'ఫిల్టర్లు:',
      openNow: 'ఇప్పుడు తెరిచి ఉంది',
      anyRating: 'ఏ రేటింగ్ అయినా',
      sortRelevance: 'వరుస: ప్రాముఖ్యత',
      sortRating: 'వరుస: అత్యధిక రేటింగ్',
      sortReviews: 'వరుస: ఎక్కువ సమీక్షలు',
      directions: 'దిశలు',
      website: 'వెబ్‌సైట్',
      operational: 'నడుస్తోంది',
      reviews: 'సమీక్షలు',
      noResults: 'ఆసుపత్రులు దొరకలేదు',
      noResultsHint: 'ఫిల్టర్లను మార్చి మళ్ళీ ప్రయత్నించండి.',
      emergencyNote: 'అత్యవసర పరిస్థితుల్లో వెంటనే 108 / 112 / 911 కు కాల్ చేయండి.',
      poweredBy: 'Google Maps Platform ద్వారా లైవ్ డేటా',
    },
    book: {
      title: 'అపాయింట్‌మెంట్ బుక్ చేయండి',
      subtitle: 'టోకెన్ జారీ చేసే ముందు డబుల్ బుకింగ్ తనిఖీ చేయబడుతుంది.',
      confirmButton: 'బుకింగ్ నిర్ధారించండి',
      reasonLabel: 'సందర్శన కారణం',
      feeLabel: 'కన్సల్టేషన్ ఫీజు:',
      payAtHospital: 'ఆసుపత్రిలో చెల్లించండి',
      payUpiDemo: 'UPI (డెమో)',
    },
    appointments: {
      title: 'నా అపాయింట్‌మెంట్లు',
      bookButton: 'అపాయింట్‌మెంట్ బుక్ చేయండి',
      cancel: 'రద్దు చేయండి',
    },
    queue: {
      activeToken: 'మీ టోకెన్',
      currentServing: 'ప్రస్తుతం చూస్తున్నది',
      peopleAhead: 'ముందున్నవారు',
      estimatedWait: 'అంచనా సమయం',
    },
    records: { title: 'వైద్య రికార్డులు & ప్రిస్క్రిప్షన్లు' },
    labs: { title: 'ధృవీకరించిన ల్యాబ్ రిపోర్ట్‌లు' },
    billing: { payTestUpi: 'చెల్లించండి (డెమో UPI)', requestRefund: 'రిఫండ్ కోరండి' },
    services: {
      wheelchair: 'వీల్‌చైర్',
      food: 'ఆహార సేవలు',
      parking: 'పార్కింగ్',
      accommodation: 'అతిథి గదులు',
      charging: 'ఛార్జింగ్ బేలు',
    },
    family: { title: 'కుటుంబ సభ్యుల ప్రొఫైళ్లు', addTitle: 'కుటుంబ సభ్యుడిని జోడించండి' },
    notifications: { title: 'నోటిఫికేషన్లు', markRead: 'చదివినట్లు గుర్తించండి' },
  },
  ta: {
    portalTitle: 'நோயாளி போர்டல்',
    languageLabel: 'மொழி',
    switchRole: 'பங்கை மாற்று / டெமோ',
    exitWebsite: 'இணையதளத்திற்கு செல்லவும்',
    demoWorkspace: 'டெமோ பணியிடம்',
    welcomePrefix: 'மீண்டும் வருக',
    welcomeSubtitle: 'சந்திப்புகளை முன்பதிவு செய்யுங்கள், நேரடி வரிசையை பார்க்கவும், அறிக்கைகளைப் பெறுங்கள் மற்றும் எந்த நகர மருத்துவமனையையும் கண்டறியுங்கள்.',
    quickActions: 'விரைவு செயல்கள்',
    tabs: {
      overview: 'மேலோட்டம்',
      findHospitals: 'மருத்துவமனைகள்',
      book: 'முன்பதிவு செய்க',
      appointments: 'என் சந்திப்புகள்',
      queue: 'நேரடி வரிசை',
      records: 'மருத்துவ பதிவுகள்',
      labs: 'ஆய்வக அறிக்கைகள்',
      billing: 'கட்டணங்கள் & பில்கள்',
      services: 'மருத்துவமனை சேவைகள்',
      family: 'என் குடும்பம்',
      notifications: 'அறிவிப்புகள்',
    },
    kpi: {
      liveQueueToken: 'நேரடி வரிசை டோக்கன்',
      none: 'இல்லை',
      aheadSuffix: 'முன்னால்',
      minLabel: 'நிமி',
      noActiveWait: 'காத்திருப்பு இல்லை',
      appointments: 'சந்திப்புகள்',
      activeUpcoming: 'நடப்பு & வரவிருக்கும்',
      verifiedLabs: 'சரிபார்க்கப்பட்ட அறிக்கைகள்',
      signedByVerifier: 'சரிபார்ப்பாளர் ஒப்புதல்',
      pendingInvoices: 'நிலுவை பில்கள்',
      demoBilling: 'டெமோ சோதனை பில்லிங்',
    },
    overview: {
      nextVisits: 'அடுத்த சந்திப்புகள்',
      bookNew: 'புதிய முன்பதிவு',
      activeFacilities: 'சேவை கோரிக்கைகள்',
      openServices: 'சேவைகளைத் திற',
    },
    findHospitals: {
      title: 'எந்த நகரத்திலும் மருத்துவமனை கண்டறியுங்கள்',
      subtitle: 'நேரடி மதிப்பீடுகள், தொலைபேசி எண்கள் மற்றும் வழிகளுடன் தேடுங்கள்.',
      searchPlaceholder: 'நகரத்தைத் தட்டச்சு செய்க (எ.கா. சென்னை, மதுரை)...',
      searchButton: 'தேடுக',
      nearMe: 'எனக்கு அருகில்',
      popularCities: 'முக்கிய நகரங்கள்:',
      filters: 'வடிகட்டிகள்:',
      openNow: 'இப்போது திறந்துள்ளது',
      anyRating: 'எந்த மதிப்பீடும்',
      sortRelevance: 'வரிசை: தொடர்பு',
      sortRating: 'வரிசை: அதிக மதிப்பீடு',
      sortReviews: 'வரிசை: அதிக மதிப்புரைகள்',
      directions: 'வழிகள்',
      website: 'இணையதளம்',
      operational: 'செயல்பாட்டில்',
      reviews: 'மதிப்புரைகள்',
      emergencyNote: 'அவசர நிலைக்கு உடனே 108 / 112 / 911 அழைக்கவும்.',
      poweredBy: 'Google Maps Platform நேரடி தரவு',
    },
    book: { title: 'சந்திப்பை முன்பதிவு செய்க', confirmButton: 'முன்பதிவை உறுதி செய்க', feeLabel: 'ஆலோசனை கட்டணம்:' },
    appointments: { title: 'என் சந்திப்புகள்', bookButton: 'புதிய முன்பதிவு', cancel: 'ரத்து செய்' },
    queue: { activeToken: 'உங்கள் டோக்கன்', currentServing: 'தற்போதைய டோக்கன்', peopleAhead: 'முன்னால் உள்ளோர்', estimatedWait: 'மதிப்பிடப்பட்ட நேரம்' },
    records: { title: 'மருத்துவ பதிவுகள் & மருந்து சீட்டுகள்' },
    labs: { title: 'சரிபார்க்கப்பட்ட ஆய்வக அறிக்கைகள்' },
    billing: { payTestUpi: 'செலுத்து (டெமோ UPI)', requestRefund: 'பணம் திரும்ப கோரு' },
    services: { wheelchair: 'சக்கர நாற்காலி', food: 'உணவு சேவை', parking: 'நிறுத்துமிடம்', accommodation: 'விருந்தினர் அறை', charging: 'சார்ஜிங்' },
    family: { title: 'குடும்ப உறுப்பினர்கள்', addTitle: 'உறுப்பினர் சேர்க்க' },
    notifications: { title: 'அறிவிப்புகள்', markRead: 'படித்ததாக குறி' },
  },
  kn: {
    portalTitle: 'ರೋಗಿ ಪೋರ್ಟಲ್',
    languageLabel: 'ಭಾಷೆ',
    switchRole: 'ಪಾತ್ರ ಬದಲಿಸಿ / ಡೆಮೊ',
    exitWebsite: 'ವೆಬ್‌ಸೈಟ್‌ಗೆ ಹಿಂತಿರುಗಿ',
    demoWorkspace: 'ಡೆಮೊ ಕಾರ್ಯಕ್ಷೇತ್ರ',
    welcomePrefix: 'ಮತ್ತೆ ಸ್ವಾಗತ',
    welcomeSubtitle: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳನ್ನು ಬುಕ್ ಮಾಡಿ, ಲೈವ್ ಕ್ಯೂ ಟ್ರ್ಯಾಕ್ ಮಾಡಿ, ಲ್ಯಾಬ್ ವರದಿಗಳನ್ನು ನೋಡಿ ಮತ್ತು ಯಾವುದೇ ನಗರದ ಆಸ್ಪತ್ರೆಗಳನ್ನು ಹುಡುಕಿ.',
    quickActions: 'ತ್ವರಿತ ಕ್ರಿಯೆಗಳು',
    tabs: {
      overview: 'ಅವಲೋಕನ',
      findHospitals: 'ಆಸ್ಪತ್ರೆ ಹುಡುಕಿ',
      book: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ',
      appointments: 'ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
      queue: 'ಲೈವ್ ಕ್ಯೂ',
      records: 'ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳು',
      labs: 'ಲ್ಯಾಬ್ ವರದಿಗಳು',
      billing: 'ಪಾವತಿಗಳು & ಬಿಲ್‌ಗಳು',
      services: 'ಆಸ್ಪತ್ರೆ ಸೇವೆಗಳು',
      family: 'ನನ್ನ ಕುಟುಂಬ',
      notifications: 'ಸೂಚನೆಗಳು',
    },
    kpi: {
      liveQueueToken: 'ಲೈವ್ ಕ್ಯೂ ಟೋಕನ್',
      none: 'ಯಾವುದೂ ಇಲ್ಲ',
      aheadSuffix: 'ಮುಂದಿದ್ದಾರೆ',
      minLabel: 'ನಿಮಿಷ',
      noActiveWait: 'ಕಾಯುವಿಕೆ ಇಲ್ಲ',
      appointments: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು',
      activeUpcoming: 'ಸಕ್ರಿಯ & ಮುಂದಿನ',
      verifiedLabs: 'ಪರಿಶೀಲಿಸಿದ ವರದಿಗಳು',
      signedByVerifier: 'ಪರಿಶೀಲಕರು ಅನುಮೋದಿಸಿದ್ದಾರೆ',
      pendingInvoices: 'ಬಾಕಿ ಬಿಲ್‌ಗಳು',
      demoBilling: 'ಡೆಮೊ ಪರೀಕ್ಷಾ ಬಿಲ್ಲಿಂಗ್',
    },
    overview: {
      nextVisits: 'ಮುಂದಿನ ಭೇಟಿಗಳು',
      bookNew: 'ಹೊಸದು ಬುಕ್ ಮಾಡಿ',
      activeFacilities: 'ಸೌಲಭ್ಯ ವಿನಂತಿಗಳು',
      openServices: 'ಸೇವೆಗಳನ್ನು ತೆರೆಯಿರಿ',
    },
    findHospitals: {
      title: 'ಯಾವುದೇ ನಗರದ ಆಸ್ಪತ್ರೆ ಹುಡುಕಿ',
      subtitle: 'ಲೈವ್ ರೇಟಿಂಗ್, ಫೋನ್ ಸಂಖ್ಯೆ ಮತ್ತು ದಿಕ್ಕುಗಳೊಂದಿಗೆ ಆಸ್ಪತ್ರೆಗಳನ್ನು ಹುಡುಕಿ.',
      searchPlaceholder: 'ಯಾವುದೇ ನಗರವನ್ನು ಟೈಪ್ ಮಾಡಿ (ಉದಾ. ಬೆಂಗಳೂರು, ಮೈಸೂರು)...',
      searchButton: 'ಆಸ್ಪತ್ರೆ ಹುಡುಕಿ',
      nearMe: 'ನನ್ನ ಹತ್ತಿರ',
      popularCities: 'ಪ್ರಮುಖ ನಗರಗಳು:',
      filters: 'ಫಿಲ್ಟರ್‌ಗಳು:',
      openNow: 'ಈಗ ತೆರೆದಿದೆ',
      anyRating: 'ಯಾವುದೇ ರೇಟಿಂಗ್',
      sortRelevance: 'ವಿಂಗಡಿಸಿ: ಪ್ರಸ್ತುತತೆ',
      sortRating: 'ವಿಂಗಡಿಸಿ: ಅತ್ಯುತ್ತಮ ರೇಟಿಂಗ್',
      sortReviews: 'ವಿಂಗಡಿಸಿ: ಹೆಚ್ಚು ವಿಮರ್ಶೆಗಳು',
      directions: 'ದಿಕ್ಕುಗಳು',
      website: 'ವೆಬ್‌ಸೈಟ್',
      operational: 'ಕಾರ್ಯನಿರತ',
      reviews: 'ವಿಮರ್ಶೆಗಳು',
      emergencyNote: 'ತುರ್ತು ಪರಿಸ್ಥಿತಿಯಲ್ಲಿ ತಕ್ಷಣ 108 / 112 / 911 ಗೆ ಕರೆ ಮಾಡಿ.',
      poweredBy: 'Google Maps Platform ಲೈವ್ ಡೇಟಾ',
    },
    book: { title: 'ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್ ಬುಕ್ ಮಾಡಿ', confirmButton: 'ಬುಕಿಂಗ್ ದೃಢೀಕರಿಸಿ', feeLabel: 'ಸಮಾಲೋಚನಾ ಶುಲ್ಕ:' },
    appointments: { title: 'ನನ್ನ ಅಪಾಯಿಂಟ್‌ಮೆಂಟ್‌ಗಳು', bookButton: 'ಹೊಸ ಬುಕಿಂಗ್', cancel: 'ರದ್ದುಮಾಡಿ' },
    queue: { activeToken: 'ನಿಮ್ಮ ಟೋಕನ್', currentServing: 'ಪ್ರಸ್ತುತ ಸೇವೆ', peopleAhead: 'ಮುಂದಿರುವವರು', estimatedWait: 'ಅಂದಾಜು ಕಾಯುವ ಸಮಯ' },
    records: { title: 'ವೈದ್ಯಕೀಯ ದಾಖಲೆಗಳು & ಔಷಧ ಚೀಟಿಗಳು' },
    labs: { title: 'ಪರಿಶೀಲಿಸಿದ ಲ್ಯಾಬ್ ವರದಿಗಳು' },
    billing: { payTestUpi: 'ಪಾವತಿಸಿ (ಡೆಮೊ UPI)', requestRefund: 'ಮರುಪಾವತಿ ವಿನಂತಿ' },
    services: { wheelchair: 'ವೀಲ್‌ಚೇರ್', food: 'ಆಹಾರ ಸೇವೆ', parking: 'ಪಾರ್ಕಿಂಗ್', accommodation: 'ಅತಿಥಿ ಕೊಠಡಿಗಳು', charging: 'ಚಾರ್ಜಿಂಗ್' },
    family: { title: 'ಕುಟುಂಬ ಸದಸ್ಯರ ಪ್ರೊಫೈಲ್‌ಗಳು', addTitle: 'ಸದಸ್ಯರನ್ನು ಸೇರಿಸಿ' },
    notifications: { title: 'ಸೂಚನೆಗಳು', markRead: 'ಓದಿದ್ದೇವೆ ಎಂದು ಗುರುತಿಸಿ' },
  },
  mr: {
    portalTitle: 'रुग्ण पोर्टल',
    languageLabel: 'भाषा',
    switchRole: 'भूमिका बदला / डेमो',
    exitWebsite: 'वेबसाइटवर परत जा',
    welcomePrefix: 'पुन्हा स्वागत आहे',
    welcomeSubtitle: 'भेटी बुक करा, लाईव्ह रांग पहा, तपासणी अहवाल वाचा आणि कोणत्याही शहरातील रुग्णालये शोधा.',
    quickActions: 'जलद कृती',
    tabs: {
      overview: 'सारांश',
      findHospitals: 'रुग्णालये शोधा',
      book: 'भेट बुक करा',
      appointments: 'माझ्या भेटी',
      queue: 'लाईव्ह रांग',
      records: 'वैद्यकीय नोंदी',
      labs: 'लॅब अहवाल',
      billing: 'देयके आणि बिले',
      services: 'रुग्णालय सेवा',
      family: 'माझे कुटुंब',
      notifications: 'सूचना',
    },
    kpi: {
      liveQueueToken: 'लाईव्ह रांग टोकन',
      appointments: 'भेटी',
      verifiedLabs: 'प्रमाणित अहवाल',
      pendingInvoices: 'थकीत बिले',
    },
    findHospitals: {
      title: 'कोणत्याही शहरातील रुग्णालय शोधा',
      searchPlaceholder: 'कोणतेही शहर टाईप करा (उदा. पुणे, मुंबई, नागपूर)...',
      searchButton: 'रुग्णालये शोधा',
      nearMe: 'माझ्या जवळ',
      openNow: 'आता उघडे',
      directions: 'दिशानिर्देश',
      emergencyNote: 'आपत्कालीन स्थितीत लगेच 108 / 112 / 911 वर कॉल करा.',
    },
  },
  bn: {
    portalTitle: 'রোগী পোর্টাল',
    languageLabel: 'ভাষা',
    switchRole: 'ভূমিকা পরিবর্তন / ডেমো',
    exitWebsite: 'ওয়েবসাইটে ফিরে যান',
    welcomePrefix: 'স্বাগতম',
    welcomeSubtitle: 'অ্যাপয়েন্টমেন্ট বুক করুন, লাইভ লাইন দেখুন, রিপোর্ট পরীক্ষা করুন এবং যেকোনো শহরের হাসপাতাল খুঁজুন।',
    quickActions: 'দ্রুত কাজ',
    tabs: {
      overview: 'সংক্ষিপ্তসার',
      findHospitals: 'হাসপাতাল খুঁজুন',
      book: 'অ্যাপয়েন্টমেন্ট নিন',
      appointments: 'আমার অ্যাপয়েন্টমেন্ট',
      queue: 'লাইভ লাইন',
      records: 'চিকিৎসা নথি',
      labs: 'ল্যাব রিপোর্ট',
      billing: 'পেমেন্ট ও বিল',
      services: 'হাসপাতাল সেবা',
      family: 'আমার পরিবার',
      notifications: 'বিজ্ঞপ্তি',
    },
    findHospitals: {
      title: 'যেকোনো শহরের হাসপাতাল খুঁজুন',
      searchPlaceholder: 'যেকোনো শহর লিখুন (যেমন কলকাতা, শিলিগুড়ি)...',
      searchButton: 'খুঁজুন',
      nearMe: 'আমার কাছে',
      openNow: 'এখন খোলা',
      directions: 'দিকনির্দেশ',
      emergencyNote: 'জরুরি অবস্থায় অবিলম্বে 108 / 112 / 911-এ কল করুন।',
    },
  },
  ml: {
    portalTitle: 'രോഗി പോർട്ടൽ',
    languageLabel: 'ഭാഷ',
    switchRole: 'റോൾ മാറ്റുക / ഡെമോ',
    exitWebsite: 'വെബ്‌സൈറ്റിലേക്ക് മടങ്ങുക',
    welcomePrefix: 'വീണ്ടും സ്വാഗതം',
    welcomeSubtitle: 'അപ്പോയിന്റ്മെന്റുകൾ ബുക്ക് ചെയ്യുക, ലൈവ് ക്യൂ കാണുക, ലാബ് റിപ്പോർട്ടുകൾ പരിശോധിക്കുക, ഏത് നഗരത്തിലെയും ആശുപത്രികൾ കണ്ടെത്തുക.',
    quickActions: 'ദ്രുത പ്രവർത്തനങ്ങൾ',
    tabs: {
      overview: 'അവലോകനം',
      findHospitals: 'ആശുപത്രികൾ കണ്ടെത്തുക',
      book: 'ബുക്ക് ചെയ്യുക',
      appointments: 'എന്റെ അപ്പോയിന്റ്മെന്റുകൾ',
      queue: 'ലൈവ് ക്യൂ',
      records: 'ചികിത്സാ രേഖകൾ',
      labs: 'ലാബ് റിപ്പോർട്ടുകൾ',
      billing: 'ബില്ലുകളും പേയ്‌മെന്റും',
      services: 'ആശുപത്രി സേവനങ്ങൾ',
      family: 'എന്റെ കുടുംബം',
      notifications: 'അറിയിപ്പുകൾ',
    },
    findHospitals: {
      title: 'ഏത് നഗരത്തിലെയും ആശുപത്രികൾ കണ്ടെത്തുക',
      searchPlaceholder: 'ഏതെങ്കിലും നഗരം ടൈപ്പ് ചെയ്യുക (ഉദാ. കൊച്ചി, തിരുവനന്തപുരം)...',
      searchButton: 'തിരയുക',
      nearMe: 'എന്റെ അടുത്ത്',
      openNow: 'ഇപ്പോൾ തുറന്നിരിക്കുന്നു',
      directions: 'വഴി കാണിക്കുക',
      emergencyNote: 'അടിയന്തര സാഹചര്യങ്ങളിൽ ഉടൻ 108 / 112 / 911 വിളിക്കുക.',
    },
  },
  gu: {
    portalTitle: 'દર્દી પોર્ટલ',
    languageLabel: 'ભાષા',
    switchRole: 'ભૂમિકા બદલો / ડેમો',
    exitWebsite: 'વેબસાઇટ પર પાછા જાઓ',
    welcomePrefix: 'ફરી સ્વાગત છે',
    welcomeSubtitle: 'એપોઇન્ટમેન્ટ બુક કરો, લાઇવ કતાર જુઓ, લેબ રિપોર્ટ મેળવો અને કોઈપણ શહેરની હોસ્પિટલ શોધો.',
    quickActions: 'ઝડપી ક્રિયાઓ',
    tabs: {
      overview: 'સારાંશ',
      findHospitals: 'હોસ્પિટલ શોધો',
      book: 'એપોઇન્ટમેન્ટ બુક કરો',
      appointments: 'મારી એપોઇન્ટમેન્ટ',
      queue: 'લાઇવ કતાર',
      records: 'મેડિકલ રેકોર્ડ',
      labs: 'લેબ રિપોર્ટ',
      billing: 'ચુકવણી અને બિલ',
      services: 'હોસ્પિટલ સેવાઓ',
      family: 'મારો પરિવાર',
      notifications: 'સૂચનાઓ',
    },
    findHospitals: {
      title: 'કોઈપણ શહેરની હોસ્પિટલ શોધો',
      searchPlaceholder: 'કોઈપણ શહેર લખો (દા.ત. અમદાવાદ, સુરત)...',
      searchButton: 'શોધો',
      nearMe: 'મારી નજીક',
      openNow: 'હવે ખુલ્લું છે',
      directions: 'દિશાઓ',
      emergencyNote: 'કટોકટીમાં તરત જ 108 / 112 / 911 પર કૉલ કરો.',
    },
  },
  es: {
    portalTitle: 'Portal del Paciente',
    languageLabel: 'Idioma',
    switchRole: 'Cambiar Rol / Demo',
    exitWebsite: 'Volver al Sitio',
    demoWorkspace: 'Espacio demo',
    welcomePrefix: 'Bienvenido de nuevo',
    welcomeSubtitle: 'Gestiona tus citas, sigue la fila en vivo, revisa informes verificados y encuentra hospitales en cualquier ciudad.',
    quickActions: 'Acciones rápidas',
    tabs: {
      overview: 'Resumen',
      findHospitals: 'Buscar Hospitales',
      book: 'Agendar Cita',
      appointments: 'Mis Citas',
      queue: 'Fila en Vivo',
      records: 'Historial Médico',
      labs: 'Informes de Lab',
      billing: 'Pagos y Facturas',
      services: 'Servicios',
      family: 'Mi Familia',
      notifications: 'Notificaciones',
    },
    kpi: {
      liveQueueToken: 'Turno en Vivo',
      none: 'Ninguno',
      aheadSuffix: 'delante',
      minLabel: 'min',
      noActiveWait: 'Sin espera activa',
      appointments: 'Citas',
      activeUpcoming: 'Activas y próximas',
      verifiedLabs: 'Informes Verificados',
      signedByVerifier: 'Firmado por verificador',
      pendingInvoices: 'Facturas Pendientes',
      demoBilling: 'Facturación en modo prueba',
    },
    overview: {
      nextVisits: 'Próximas Visitas',
      bookNew: 'Nueva Cita',
      noVisitsYet: 'Aún no hay citas programadas.',
      activeFacilities: 'Solicitudes Activas',
      openServices: 'Abrir Servicios',
      noFacilitiesYet: 'No hay solicitudes activas.',
    },
    findHospitals: {
      title: 'Encuentra Hospitales en Cualquier Ciudad',
      subtitle: 'Busca hospitales reales en todo el mundo con calificaciones, teléfonos y rutas.',
      searchPlaceholder: 'Escribe cualquier ciudad (ej. Madrid, México, Bogotá)...',
      searchButton: 'Buscar',
      nearMe: 'Cerca de mí',
      popularCities: 'Ciudades populares:',
      filters: 'Filtros:',
      openNow: 'Abierto ahora',
      anyRating: 'Cualquier calificación',
      sortRelevance: 'Orden: Relevancia',
      sortRating: 'Orden: Mejor calificados',
      sortReviews: 'Orden: Más reseñas',
      directions: 'Cómo llegar',
      website: 'Sitio web',
      operational: 'Operativo',
      reviews: 'reseñas',
      noResults: 'No se encontraron hospitales',
      noResultsHint: 'Intenta cambiar los filtros o buscar otra ciudad.',
      emergencyNote: 'En caso de emergencia médica, llama al 108 / 112 / 911 de inmediato.',
      poweredBy: 'Datos en vivo de Google Maps Platform',
    },
    book: { title: 'Agendar una Cita', confirmButton: 'Confirmar Cita', feeLabel: 'Tarifa de consulta:' },
    appointments: { title: 'Mis Citas', bookButton: 'Agendar Cita', cancel: 'Cancelar' },
    queue: { activeToken: 'Tu Turno Activo', currentServing: 'Atendiendo Ahora', peopleAhead: 'Personas Delante', estimatedWait: 'Espera Estimada' },
    records: { title: 'Historial Médico y Recetas' },
    labs: { title: 'Informes de Laboratorio Verificados' },
    billing: { payTestUpi: 'Pagar (Demo UPI)', requestRefund: 'Solicitar Reembolso' },
    services: { wheelchair: 'Silla de ruedas', food: 'Comida', parking: 'Estacionamiento', accommodation: 'Habitaciones', charging: 'Carga' },
    family: { title: 'Perfiles Familiares', addTitle: 'Agregar Familiar' },
    notifications: { title: 'Notificaciones', markRead: 'Marcar leído' },
  },
};

export function isSupportedPatientLanguage(value: string | null | undefined): value is PatientLanguageCode {
  if (!value) return false;
  return PATIENT_LANGUAGES.some((lang) => lang.code === value);
}

/**
 * Resolves the Patient Portal language strictly from saved preference or browser locale, falling back to English.
 */
export function resolvePatientLanguage(
  savedCode?: string | null,
  browserLocale?: string | null
): PatientLanguageCode {
  if (isSupportedPatientLanguage(savedCode)) {
    return savedCode;
  }
  if (browserLocale) {
    const primary = browserLocale.toLowerCase().split(/[-_]/)[0];
    if (isSupportedPatientLanguage(primary)) {
      return primary;
    }
  }
  return 'en';
}

/**
 * Returns complete localized copy for the Patient Portal with safe English fallback for every key.
 */
export function getPatientCopy(lang: PatientLanguageCode): PatientCopy {
  const override = TRANSLATION_OVERRIDES[lang] ?? {};
  return {
    ...EN_COPY,
    ...override,
    tabs: { ...EN_COPY.tabs, ...(override.tabs ?? {}) },
    kpi: { ...EN_COPY.kpi, ...(override.kpi ?? {}) },
    overview: { ...EN_COPY.overview, ...(override.overview ?? {}) },
    findHospitals: { ...EN_COPY.findHospitals, ...(override.findHospitals ?? {}) },
    book: { ...EN_COPY.book, ...(override.book ?? {}) },
    appointments: { ...EN_COPY.appointments, ...(override.appointments ?? {}) },
    queue: { ...EN_COPY.queue, ...(override.queue ?? {}) },
    records: { ...EN_COPY.records, ...(override.records ?? {}) },
    labs: { ...EN_COPY.labs, ...(override.labs ?? {}) },
    billing: { ...EN_COPY.billing, ...(override.billing ?? {}) },
    services: { ...EN_COPY.services, ...(override.services ?? {}) },
    family: { ...EN_COPY.family, ...(override.family ?? {}) },
    notifications: { ...EN_COPY.notifications, ...(override.notifications ?? {}) },
  };
}
