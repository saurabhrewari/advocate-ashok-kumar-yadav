export const LAWYER = {
  name: 'Advocate Ashok Kumar Yadav',
  short: 'Adv. Ashok Kumar Yadav',
  experience: 9,
  chamber: 'Chamber No. 415',
  block: 'Lawyer Chamber Block 2',
  court: 'District Court Complex, Rewari',
  state: 'Haryana – 123401',
  barCouncil: 'Bar Council of Punjab & Haryana',
  barAssociation: 'District Bar Association, Rewari',
  hours: '10 AM – 4 PM',
  days: 'Monday to Saturday',
  email: 'chamber415.ashokkumar@rewarilaw.in',
  upiId: 'adv.ashokkumar.rewari@okaxis',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=District+and+Sessions+Court+Complex+Rewari+Haryana',
};

export const PRACTICE_AREAS = [
  {
    id: 'property-land',
    title: 'Property & Land',
    hi: 'जमीन व प्रॉपर्टी',
    sub: 'Registry, mutation & partition',
    icon: 'Landmark',
  },
  {
    id: 'criminal-bail',
    title: 'Criminal & Bail',
    hi: 'फौजदारी व जमानत',
    sub: 'Regular, anticipatory bail & FIR',
    icon: 'ShieldCheck',
  },
  {
    id: 'civil-litigation',
    title: 'Civil & Recovery',
    hi: 'सिविल व वसूली',
    sub: 'Stay orders, injunctions & suits',
    icon: 'Scale',
  },
  {
    id: 'matrimonial-family',
    title: 'Family & Divorce',
    hi: 'पारिवारिक मामले',
    sub: 'Divorce, maintenance & custody',
    icon: 'Users',
  },
  {
    id: 'cheque-bounce',
    title: 'Cheque Bounce',
    hi: 'धारा 138 NI Act',
    sub: 'Legal notice & Section 138 defence',
    icon: 'FileText',
  },
  {
    id: 'mact-revenue',
    title: 'Accident & Revenue',
    hi: 'MACT व राजस्व',
    sub: 'Motor accident claims & tehsil',
    icon: 'Car',
  },
];

export const TIME_SLOTS = [
  { id: 'morning', label: 'Morning', time: '10 – 1', endHour: 13, modes: ['chamber', 'phone'] },
  { id: 'afternoon', label: 'Afternoon', time: '2 – 4', endHour: 16, modes: ['chamber', 'phone'] },
  { id: 'evening', label: 'Evening', time: '5 – 7', endHour: 19, modes: ['phone'] },
];

export const FAQS = [
  {
    q: 'Is the chamber visit really free?',
    a: 'Yes. Your first case discussion at Chamber 415 costs nothing.',
  },
  {
    q: 'How does the ₹99 phone advice work?',
    a: 'Book a slot, pay ₹99 by UPI, and Advocate Ashok Kumar Yadav calls you back personally.',
  },
  {
    q: 'What should I bring?',
    a: 'Copies of any papers you have — registry, FIR, court notice, cheque or agreement.',
  },
  {
    q: 'Is my matter kept private?',
    a: 'Always. Every conversation is fully confidential.',
  },
];
