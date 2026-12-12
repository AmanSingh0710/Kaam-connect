export const COLORS = {
  primary: '#FFC928',
  primaryDark: '#E5AD00',
  secondary: '#FFFFFF',
  background: '#F7F7F2',
  surface: '#FFFFFF',
  text: '#242424',
  muted: '#858585',
  border: '#EEEEEE',
  success: '#16A34A',
  error: '#DC2626',
  warning: '#F59E0B',
  white: '#FFFFFF',
  black: '#000000',
};


export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
};

export const TYPOGRAPHY = {
  small: 12,
  caption: 13,
  body: 14,
  button: 15,
  subtitle: 16,
  heading: 20,
  title: 24,
};

export const APP_CONFIG = {
  appName: 'KaamConnect',
  version: '1.0.0',
  platformFee: 10,
  defaultLanguage: 'en',
  supportedLanguages: ['en', 'hi'],
};

export const LABOUR_CATEGORIES = [
  { id: 'Electrician', en: 'Electrician', hi: 'इलेक्ट्रीशियन', icon: 'flash' },
  { id: 'Plumber', en: 'Plumber', hi: 'प्लंबर', icon: 'water' },
  { id: 'Carpenter', en: 'Carpenter', hi: 'बढ़ई', icon: 'hammer' },
  { id: 'Painter', en: 'Painter', hi: 'पेंटर', icon: 'color-palette' },
  { id: 'Mason', en: 'Mason', hi: 'राजमिस्त्री', icon: 'layers' },
  { id: 'Construction Worker', en: 'Construction Worker', hi: 'निर्माण मजदूर', icon: 'construct' },
  { id: 'House Cleaning', en: 'House Cleaning', hi: 'घर की सफाई', icon: 'sparkles' },
  { id: 'Housekeeping', en: 'Housekeeping', hi: 'हाउसकीपिंग', icon: 'home' },
  { id: 'Gardener', en: 'Gardener', hi: 'माली', icon: 'leaf' },
  { id: 'AC Technician', en: 'AC Technician', hi: 'एसी तकनीशियन', icon: 'snow' },
  { id: 'Welder', en: 'Welder', hi: 'वेल्डर', icon: 'flame' },
  { id: 'General Labour', en: 'General Labour', hi: 'सामान्य मजदूर', icon: 'people' },
];

export const TRANSLATIONS = {
  en: {
    appName: 'KaamConnect',
    tagline: 'Verified Local Workers, Hourly & Daily',
    selectRole: 'Continue As',
    customerRole: 'Book a Worker (Customer)',
    labourRole: 'Find Work & Earn (Labour)',
    searchPlaceholder: 'Search electrician, plumber, painter...',
    nearbyWorkers: 'Nearby Verified Workers',
    bookNow: 'Book Now',
    viewProfile: 'View Profile',
    hourly: 'Hourly',
    daily: 'Daily',
    verified: 'Verified',
    available: 'Available',
    offline: 'Offline',
    commissionNote: '₹10 platform fee charged only when booking is accepted.',
    enterOtp: 'Enter OTP',
    verify: 'Verify & Continue',
    myBookings: 'My Bookings',
    wallet: 'Wallet',
    earnings: 'Earnings',
    profile: 'Profile',
    logout: 'Logout',
  },
  hi: {
    appName: 'कामकनेक्ट',
    tagline: 'सत्यापित स्थानीय कारीगर, प्रति घंटा या दैनिक',
    selectRole: 'अपनी भूमिका चुनें',
    customerRole: 'कारीगर बुक करें (ग्राहक)',
    labourRole: 'काम पाएं और कमाएं (कारीगर)',
    searchPlaceholder: 'इलेक्ट्रीशियन, प्लंबर, पेंटर खोजें...',
    nearbyWorkers: 'नज़दीकी सत्यापित कारीगर',
    bookNow: 'अभी बुक करें',
    viewProfile: 'प्रोफ़ाइल देखें',
    hourly: 'प्रति घंटा',
    daily: 'दैनिक',
    verified: 'सत्यापित',
    available: 'उपलब्ध',
    offline: 'ऑफ़लाइन',
    commissionNote: 'बुकिंग स्वीकार करने पर केवल ₹10 प्लेटफॉर्म शुल्क लगता है।',
    enterOtp: 'ओटीपी दर्ज करें',
    verify: 'सत्यापित करें',
    myBookings: 'मेरी बुकिंग',
    wallet: 'वॉलेट',
    earnings: 'कमाई',
    profile: 'प्रोफ़ाइल',
    logout: 'लॉगआउट',
  },
};
