/** Every fixed piece of text in the web app. Text that describes data comes from the API instead. */
export const strings = {
  startFailed: 'Hospimind could not start. Please reload the page, or contact support if it happens again.',
  illustrativeData: 'Illustrative data',
  comingSoon: 'Coming soon',
  loading: 'Loading',
  loadFailed: 'Could not load this.',
  tryAgain: 'Try again',
  nav: {
    label: 'Main menu',
    command: 'Command dashboard',
    beds: 'Beds & patient flow',
    revenue: 'Revenue & claims',
    workforce: 'Workforce',
    approvals: 'Approvals',
    housekeeping: 'Housekeeping & ops',
    referrals: 'Referral CRM',
    opExperience: 'OP experience',
    afterCare: 'Patient after-care',
  },
  tenant: (name: string, branches: number) =>
    `${name} · ${branches} ${branches === 1 ? 'branch' : 'branches'}`,
  watching: {
    title: 'Hospimind is watching',
    body: (models: number, minutes: number) =>
      `${models} AI models live across beds, staff, money and service. Last sync ${minutes === 0 ? 'just now' : `${minutes} min ago`}.`,
  },
  command: {
    title: 'Command dashboard',
    subtitle: 'All six branches, live, with what Hospimind expects next',
  },
  notBuilt: 'This screen is not built yet.',
  notFound: { title: 'Page not found', body: 'Choose a page from the menu.' },
} as const;
