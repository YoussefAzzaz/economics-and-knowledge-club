export const SITE_CONFIG = {
  shortName: 'EKC',
  clubNameAr: 'نادي الاقتصاد والمعرفة',
  clubNameLatin: 'Economics and Knowledge Club',
  routes: {
    home: '/',
    register: '/register',
    leaderDashboard: '/leader-portal',
  },
  googleSheets: {
    /**
     * Deployed Google Apps Script Web App URL (ending in /exec).
     */
    appsScriptUrl:
      'https://script.google.com/macros/s/AKfycbwZNrTxEipy3T5SvVJhM6rGj4E77N7ri3aPHekBceN7zCyoiFlj2HsLl1aYjO8C4TlM/exec',
  },
  registrationFormUrl: 'https://forms.gle/PfwVP89g9zH2snDP9',
  social: {
    instagram: 'https://www.instagram.com/ekcuniv29/',
    facebook: 'https://www.facebook.com/profile.php?id=61572332589284',
  },
  map: {
    embedUrl:
      'https://maps.google.com/maps?q=Facult%C3%A9%20des%20Sciences%20%C3%89conomiques%2C%20Commerciales%20et%20des%20Sciences%20de%20Gestion%2C%20Universit%C3%A9%20Mustapha%20Stambouli%2C%20Mascara&z=15&output=embed',
    externalUrl:
      'https://www.google.com/maps/search/?api=1&query=Facult%C3%A9+des+Sciences+%C3%89conomiques%2C+Commerciales+et+des+Sciences+de+Gestion%2C+Universit%C3%A9+Mustapha+Stambouli%2C+Mascara',
  },
} as const;
