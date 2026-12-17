/** Every fixed piece of text in the phone app. Text that describes data comes from the API instead. */
export const strings = {
  startFailed: 'Hospimind could not start. Please close the app and open it again.',
  screenFailed: 'Something went wrong on this screen.',
  illustrativeData: 'Illustrative data',
  comingSoonDemo: 'Coming soon (demo)',
  loading: 'Loading',
  loadFailed: 'Could not load this.',
  tryAgain: 'Try again',
  actionFailed: 'That did not work. Please try again.',
  close: 'Close',
  back: 'Back',
  confidence: (label: string) => `Confidence ${label}`,
  tabs: { home: 'Home', ask: 'Ask AI', approvals: 'Approvals', me: 'Me' },
  home: {
    live: (branches: number, time: string) =>
      `${branches} ${branches === 1 ? 'branch' : 'branches'} · live · ${time}`,
    ask: 'Ask Hospimind anything…',
    tileHint: { breakdown: 'Shows each branch', approvals: 'Opens approvals' },
  },
  ask: {
    title: 'Ask Hospimind',
    subtitle: 'Live data · English or Telugu',
    intro: 'Ask about beds, staff, money, claims, approvals or referrals, or pick a question below.',
    /** Offered before the first question. After that the API suggests what to ask next. */
    starters: [
      'Which branch will run out of ICU beds first this week?',
      'ఈ నెల ఆదాయం టార్గెట్ చేరుతుందా?',
      'Who is absent today?',
      'Top 5 unpaid claims',
    ],
    suggestions: 'Suggested questions',
    /** Read out by screen readers, because the two sides of the chat only differ in looks. */
    you: 'You asked:',
    inputLabel: 'Your question',
    placeholder: 'Ask about beds, staff, money…',
    send: 'Send',
    thinking: 'Looking at the live data…',
    failed: 'Could not get an answer.',
    voice: {
      languages: { en: 'English', te: 'Telugu' },
      start: 'Ask by voice',
      stop: 'Stop listening',
      listening: (language: string) => `Listening in ${language}…`,
      notAllowed: 'Please allow the microphone for Hospimind in your phone settings.',
      unavailable: 'This phone cannot turn speech into text by itself. Please type your question.',
      noLanguage: (language: string) =>
        `This phone cannot listen in ${language} by itself. Please type your question.`,
      downloading: (language: string) =>
        `The phone needs its ${language} voice pack and will download it. Please try again in a few minutes.`,
      nothingHeard: 'Did not hear a question. Please try again.',
      failed: 'Voice input did not work. Please try again, or type your question.',
    },
  },
  briefing: {
    eyebrow: 'Your AI briefing',
    audio: (language: string, length: string) => `${language} · ${length}`,
    listen: (language: string) => `Listen in ${language}`,
  },
  notifications: {
    title: 'Notifications',
    unread: (count: number) => `Notifications, ${count} unread`,
    none: 'No notifications right now.',
  },
  breakdown: {
    titles: {
      beds: 'Beds by branch',
      critical: 'Critical patients by branch',
      revenue: 'Revenue today by branch',
    },
    group: 'Whole group',
    beds: (occupied: string, total: string, pct: string) => `${occupied}/${total} · ${pct}`,
    icuFree: (count: string) => `${count} ICU free`,
    noIcu: 'No ICU',
    erWaiting: (count: string) => `${count} waiting in ER`,
    noEr: 'No emergency room',
    share: (pct: string) => `${pct} of the group`,
  },
  approvals: {
    title: (count: string | undefined) => (count === undefined ? 'Approvals' : `Approvals · ${count}`),
    subtitle: 'Checked by Hospimind before they reach you',
    /** Follows the number: "3 pass policy · ₹2.1 L total". */
    passPolicy: (count: number, amount: string) =>
      `${count === 1 ? 'passes' : 'pass'} policy · ${amount} total`,
    approveAll: (count: string) => `Approve ${count}`,
    confirmAll: {
      title: (count: number) => `Approve ${count} ${count === 1 ? 'request' : 'requests'}?`,
      body: (amount: string) =>
        `Worth ${amount} in total. This covers every type of request that passes your policy. It cannot be undone.`,
      confirm: (count: string) => `Yes, approve ${count}`,
      cancel: 'Cancel',
    },
    approvedAllToast: (count: number, amount: string) =>
      `${count} ${count === 1 ? 'request' : 'requests'} approved, ${amount} in total.`,
    typeFilter: 'Type of request',
    filters: { all: 'All', discount: 'Discounts', purchase: 'Purchases', refund: 'Refunds' },
    types: { discount: 'Discount', purchase: 'Purchase', refund: 'Refund' },
    eyebrow: (type: string, branch: string) => `${type} · ${branch}`,
    verdicts: { approve: 'Approve', your_call: 'Your call', hold: 'Hold' },
    verdict: (verdict: string, score: string) => `${verdict} · ${score} fit`,
    approve: 'Approve',
    decline: 'Decline',
    /** Read out by screen readers, because every card has the same two buttons. */
    buttonFor: (button: string, request: string) => `${button}: ${request}`,
    approvedToast: (request: string) => `Approved: ${request}`,
    declinedToast: (request: string) => `Declined: ${request}`,
    none: 'Nothing is waiting for you here.',
  },
  me: {
    hospital: 'Hospital',
    branches: 'Branches',
    allBranches: 'All branches',
    sampleData:
      'The people, numbers and requests in this app are made up. Nothing here comes from a hospital system.',
    signOut: 'Sign out',
  },
  alerts: {
    /** The name in the phone's own notification settings. */
    channel: 'Urgent alerts',
    title: 'Alerts on this phone',
    intro: (alert: string) =>
      `See how an urgent alert reaches you, also when the phone is locked: “${alert}”. Tap it to open the details.`,
    send: 'Send a sample alert',
    scheduled: (seconds: number) =>
      `The alert comes in about ${seconds} seconds. You can lock the phone now.`,
    notAllowed: 'Please allow notifications for Hospimind in your phone settings.',
    none: 'No urgent alerts are open right now.',
  },
  bedPlan: {
    title: 'AI bed plan',
    eyebrow: { suggested: 'Suggested', accepted: 'Accepted' },
    why: 'Why:',
    accept: 'Accept plan',
    accepted: 'Plan accepted',
    acceptedToast: 'Plan accepted. The bed board is up to date.',
    none: 'No bed moves suggested for this branch right now.',
  },
  icu: {
    title: 'ICU beds',
    total: (branch: string, occupied: number, capacity: number) =>
      `${branch} · ${occupied} of ${capacity} occupied`,
    status: {
      occupied: 'Occupied',
      critical: 'Critical',
      dischargeDue: 'Discharge due',
      cleaning: 'Being cleaned',
      free: 'Free',
      reserved: 'Reserved',
    },
    chance: (pct: string) => `AI: ${pct} chance of discharge today`,
    none: 'This branch has no ICU.',
  },
  claims: {
    title: 'Claims at rejection risk',
    total: (count: number, amount: string) => `${count} ${count === 1 ? 'claim' : 'claims'} · ${amount}`,
    details: (payer: string, patientCase: string, branch: string) => `${payer} · ${patientCase} · ${branch}`,
    risk: (pct: string) => `${pct} risk`,
    fixOnWeb: 'AI checks each claim against past rejections. Claims can be fixed in the web app.',
    none: 'No claims are at risk right now.',
  },
} as const;
