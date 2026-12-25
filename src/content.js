// All project copy lives here. Edit this file to change the pop-ups.
export const PROJECTS = [
  {
    id: 'delivery', name: 'Water delivery', kind: 'Ordering and delivery tracking', tint: '#2fc1df', on: '#14172b', soft: '#dbf5fb',
    demoTitle: 'Click any house to place an order', note: 'A recreation with sample data. The client’s name and system are kept private.',
    problem: 'A large bottled-water company delivers to homes and businesses. They needed one system of their own that shows every order from the moment it is placed until it reaches the door.',
    built: 'An ordering system joined to delivery tracking. Customers order, operations assign a driver, and everyone sees the same status along the way.',
    business: 'If you deliver anything, the same idea fits: one place for orders, drivers and status, instead of phone calls, messages and a spreadsheet.',
    decisions: ['One status trail, shared by customers, operations and drivers.', 'Each delivery is tracked along its route, not just marked done.', 'The client owns the system and its data.'],
    stack: ['REST APIs', 'Data modelling', 'Live tracking', 'Dashboards'], links: [],
  },
  {
    id: 'documents', name: 'Document tool', kind: 'Unstructured to structured', tint: '#ffcd29', on: '#14172b', soft: '#fff3c9',
    demoTitle: 'Paste any message or letter', note: 'A recreation that uses simple pattern rules in your browser. Nothing you paste leaves this page. The real project is private.',
    problem: 'Orders, dates and amounts arrive buried in emails, letters and PDFs. Someone has to read each one and retype it.',
    built: 'A tool that takes an unstructured document, finds the details that matter and returns them as clean, structured data you can check and reuse.',
    business: 'Useful if your team copies details from purchase orders, invoices, forms or emails into another system.',
    decisions: ['Every value points back to where it was found.', 'A person checks the result before it is used.', 'The output is a plain table that other software can read.'],
    stack: ['Document parsing', 'Data extraction', 'Validation'], links: [],
  },
  {
    id: 'prism', name: 'Prism', kind: 'Mac app, open source', tint: '#4b2bea', on: '#ffffff', soft: '#e6e1ff',
    demoTitle: 'Give it a rough idea', note: 'A simplified version that runs in your browser. The real app writes prompts with Google Gemini and has eight modes.',
    problem: 'A vague question gets a vague answer. Most people know what they want from AI, but not how to ask for it.',
    built: 'A small desktop widget for the Mac. You type a rough idea, choose what kind of help you need, and it hands back a complete prompt you can paste into any AI tool.',
    business: 'The same approach can turn rough requests from your team into complete briefs, replies or reports.',
    decisions: ['One input card and nothing else, so it stays out of the way.', 'Modes for different jobs, such as building, writing and deciding.', 'It works with a free Gemini key, so there is no subscription.'],
    stack: ['Swift', 'Google Gemini API', 'Homebrew'], links: [['View the code', 'https://github.com/OmDesai1221/prism']],
  },
  {
    id: 'framewise', name: 'Framewise', kind: 'iPhone app, open source', tint: '#ff6a45', on: '#14172b', soft: '#ffe5dc',
    demoTitle: 'Line up the photo', note: 'A simplified version of the real rules. The app reads the live camera and motion sensors instead of a drawing.',
    problem: 'Most disappointing photos go wrong before the button is pressed. The phone is tilted, or the person is in the wrong place.',
    built: 'A native iPhone camera that watches the frame and gives one instruction at a time until the picture works. Everything happens on the phone. No photo is ever uploaded.',
    business: 'It shows I can build a complete phone app that uses the camera, works offline and keeps customer data on the phone.',
    decisions: ['One instruction at a time, because nobody can follow four at once.', 'It waits before changing its mind, so the advice never flickers.', 'It works offline, with no account and no tracking.'],
    stack: ['Swift', 'SwiftUI', 'Apple Vision', 'AVFoundation', 'Core Motion'], links: [['View the code', 'https://github.com/OmDesai1221/framewise']],
  },
];
