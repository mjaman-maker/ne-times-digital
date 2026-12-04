// Initial content for a fresh project (categories, settings, static pages).
// Used by scripts/seed-emulator.mjs and for the one-time production seed.
// Edit pages afterwards in the CMS (Pages); these are starting drafts only.

export const categories = [
  { id: "assam", name: "Assam", description: "News from across Assam.", order: 1, inNav: true, onHome: true },
  { id: "northeast", name: "Northeast", description: "Arunachal, Manipur, Meghalaya, Mizoram, Nagaland, Sikkim and Tripura.", order: 2, inNav: true, onHome: true },
  { id: "india", name: "India", description: "National news that matters to the Northeast.", order: 3, inNav: true, onHome: true },
  { id: "politics", name: "Politics", description: "Governments, elections and policy.", order: 4, inNav: true, onHome: false },
  { id: "education", name: "Education", description: "Schools, exams, universities and careers.", order: 5, inNav: true, onHome: true },
  { id: "sports", name: "Sports", description: "Football, boxing, cricket and more from the region.", order: 6, inNav: true, onHome: false },
  { id: "business", name: "Business", description: "Tea, oil, tourism, start-ups and the regional economy.", order: 7, inNav: false, onHome: false },
];

export const settings = {
  socials: { facebook: "", x: "", youtube: "", instagram: "", whatsapp: "" },
  liveTvUrl: "",
  contactEmail: "",
  contactPhone: "",
  address: "Guwahati, Assam, India",
  tickerFallback: [],
};

// Wrap plain lines in <p>; lines that already start with a block tag pass through.
const p = (...paras) =>
  paras.map((x) => (/^<(h[1-6]|ul|ol|p|blockquote)[ >]/.test(x) ? x : `<p>${x}</p>`)).join("");

export const pages = {
  about: {
    title: "About Us",
    content: p(
      "NE Time Digital is an independent digital news publication covering Assam and the eight states of Northeast India. We report on politics, public services, education, the economy, culture and sport, with a focus on how decisions made in Dispur, Shillong, Imphal and New Delhi affect people's daily lives.",
      "<h2>What we do</h2>",
      "We publish breaking news, ground reports, explainers, opinion and video. Our stories are written for phones first, so they load fast even on slow connections.",
      "<h2>Our newsroom</h2>",
      "We are based in Guwahati and work with correspondents and contributors across the region. You can read about our reporters on their author pages, linked from every story.",
      "<h2>Get in touch</h2>",
      'Have a story we should cover, a correction, or feedback? <a href="/contact">Contact the newsroom</a> or <a href="/contact?kind=tip">send us a tip</a>.',
    ),
  },
  "editorial-standards": {
    title: "Editorial Standards",
    content: p(
      "These standards guide everything we publish.",
      "<h2>Accuracy</h2>",
      "We verify facts before publishing and attribute information to its source. Where we cannot confirm something, we say so.",
      "<h2>Fairness and independence</h2>",
      "We seek comment from people and organisations we report on, and we give them reasonable time to respond. Our editorial decisions are not influenced by advertisers, owners or political interests.",
      "<h2>Opinion</h2>",
      "Opinion pieces are clearly labelled and reflect the views of their authors, not of NE Time Digital.",
      "<h2>Corrections</h2>",
      'When we get something wrong, we correct it promptly and note significant corrections in the story. To report an error, <a href="/contact">contact us</a> with a link to the story.',
      "<h2>Sources</h2>",
      "We protect confidential sources. We do not pay for information.",
      "<h2>Reader comments</h2>",
      "Comments must be respectful and on topic. We remove abuse, hate speech, personal attacks, spam and anything that could be unlawful. Readers can report a comment and our editors review reports.",
    ),
  },
  privacy: {
    title: "Privacy Policy",
    content: p(
      "This policy explains what personal information NE Time Digital collects when you use this website, and how we use it.",
      "<h2>Information we collect</h2>",
      "<ul><li><strong>Comments:</strong> if you sign in with Google to comment, we receive your name, profile photo and email address from Google. Your name and photo are shown with your comments.</li><li><strong>Newsletter:</strong> if you subscribe, we store your email address and the date you joined.</li><li><strong>Contact form:</strong> if you write to us, we store the name, email, optional phone number and message you send.</li><li><strong>Usage data:</strong> we use Google Analytics (through Firebase) to understand which pages are read, using cookies and similar identifiers. Our hosting provider also keeps standard server logs, such as IP addresses, for security.</li></ul>",
      "<h2>How we use it</h2>",
      "We use this information to run the website, publish your comments, send the newsletter you asked for, reply to your messages and improve our journalism. We do not sell your personal information.",
      "<h2>Service providers</h2>",
      "The site is hosted on Google Firebase, which processes data on our behalf. Videos are embedded from YouTube using its privacy-enhanced mode.",
      "<h2>Your choices</h2>",
      'Every newsletter includes an unsubscribe link. You can delete your own comments at any time. To ask us to access or delete other information we hold about you, <a href="/contact">contact us</a>.',
      "<h2>Changes</h2>",
      "We may update this policy. The date at the top of this page shows when it last changed.",
    ),
  },
  terms: {
    title: "Terms of Use",
    content: p(
      "By using this website you agree to these terms.",
      "<h2>Our content</h2>",
      "Articles, photographs, videos and graphics on this site belong to NE Time Digital or its licensors. You may share links and short quotations with credit, but you may not republish our content in full without written permission.",
      "<h2>Comments</h2>",
      'You are responsible for what you post. Do not post anything unlawful, abusive, misleading or that infringes others\' rights. We may remove comments and block accounts that break these terms or our <a href="/page/editorial-standards">editorial standards</a>.',
      "<h2>No warranty</h2>",
      "We work hard to be accurate, but the site is provided “as is”. We are not liable for decisions made on the basis of information published here.",
      "<h2>Links</h2>",
      "We link to other websites for reference. We are not responsible for their content.",
      "<h2>Contact</h2>",
      'Questions about these terms? <a href="/contact">Contact us</a>.',
    ),
  },
  cookies: {
    title: "Cookie Policy",
    content: p(
      "We use a small number of cookies and similar browser storage.",
      "<ul><li><strong>Essential:</strong> keeping you signed in if you sign in to comment.</li><li><strong>Preferences:</strong> remembering your light or dark theme (stored in your browser only).</li><li><strong>Analytics:</strong> Google Analytics cookies that help us count visits and see which stories are read.</li><li><strong>Embedded video:</strong> YouTube may set cookies when you play a video.</li></ul>",
      "You can block or delete cookies in your browser settings. The site will still work, although you may need to sign in again.",
    ),
  },
  advertise: {
    title: "Advertise With Us",
    content: p(
      "Reach readers across Assam and Northeast India on a fast, mobile-first news site.",
      "We offer display placements, sponsored newsletters and branded content, always clearly labelled as advertising and kept separate from our journalism.",
      '<a href="/contact?kind=advertise">Tell us about your campaign</a> and our team will get back to you with options and rates.',
    ),
  },
  careers: {
    title: "Careers",
    content: p(
      "We are always interested in hearing from reporters, photographers, video journalists and editors who know the Northeast and care about public-interest journalism.",
      "We especially welcome correspondents outside Guwahati and people who report in more than one of the region's languages.",
      '<a href="/contact?kind=reporter">Introduce yourself</a> with a few lines about your experience and links to your work.',
    ),
  },
};
