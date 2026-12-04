# Lumi: company facts to fill in

Lumi (the ilumo chatbot on the website and WhatsApp) reads this file. Whatever you write after
**Answer:** becomes something Lumi can tell customers. Anything left blank, Lumi will not guess:
it says the line under "If blank" and offers to connect the person with the team.

## How to fill it in

- Write after `Answer:` on the same line, or on the lines below it. Plain sentences are fine.
- The examples are only there to show the kind of answer. Do not copy them unless they are true.
- Items marked **★** matter most. Fill those before launch. The rest can come later.
- If something should stay private, write `PRIVATE`. Lumi will say the team can share it directly.
- If the answer is "it depends", say what it depends on. That is still useful to Lumi.

Already known, so not asked again here: email (ilumotechnologies@gmail.com), phone/WhatsApp
(0901 747 1535), the six services, the 4-step process, and the product and portfolio details in
`src/data/site.ts` and `src/data/work.ts`.

---

## 1. Company basics

### ★ 1.1 Where is ilumo based, and where do you work?
Example: Abuja, Nigeria. We work with clients across Nigeria and abroad, mostly remotely.
If blank: "We work with clients remotely. The team can tell you more about meeting in person."
Answer: Benin city, Edo state, Nigeria. We work with clients across Nigeria, and abroad, mostly remotely.

### 1.2 Office address customers can visit (or "no walk-in office")
Example: No walk-in office. Meetings are online or at the client's location by appointment.
Answer: No walk-in office. Meetings are online or at the client's location by appointment.

### ★ 1.3 Business hours and time zone
Example: Monday–Friday, 9am–5pm WAT. WhatsApp messages answered within a few hours on weekdays.
If blank: "The team usually replies on working days."
Answer: Monday–Friday, 8am–5pm WAT. WhatsApp messages answered within 30 minutes on weekdays and a few hours on weekends

### 1.4 Year founded
Answer: 2026

### 1.5 Founder / leadership names and roles (only names you are happy to share publicly)
Example: Jane Doe, Founder & Lead Engineer.
Answer: Joseph Akharume, Founder & Lead Engineer. Kate Owinjen, Cofounder and Content strategist.

### 1.6 Team size (rough is fine, for example "a team of 5 plus trusted partners")
Answer: A team of 5 plus trusted partners

### 1.7 Is ilumo a registered company? (CAC number only if you want it public)
Answer: In the process of rgistration

### 1.8 Social media links
- Instagram: https://www.instagram.com/ilumo_technologies
- Facebook:
- X / Twitter: https://x.com/ilumotech
- LinkedIn: https://www.linkedin.com/company/ilumo-technologies/
- TikTok: https://www.tiktok.com/@ilumotech
- YouTube: https://youtube.com/@ypnconnect-soft5154?si=r9vxpGLOtdw62wpj
- ★ ilumo AI Hub channel (where people should follow it): https://whatsapp.com/channel/0029VbE2FkyCxoB1pA2Wtn3w

---

## 2. Pricing

Customers ask about price more than anything else. Pick one approach per service:

- **A. Starting prices**: "Business websites start from ₦X." Recommended. Customers get a real
  idea of cost, and the final quote still comes after a consult.
- **B. Quote only**: Lumi explains what affects the price, then books a free consult.
- **C. Fixed packages**: exact prices. Use only for things that really have fixed prices,
  such as a training course or a monthly social media plan.

### ★ 2.1 Pricing table
Fill the columns you can. Write `quote` where you prefer not to give a figure.

| Service | Approach (A/B/C) | Starting price (₦) | Starting price (USD, for clients abroad) | Typical timeline |
|---|---|---|---|---|
| AI chatbot / customer-service agent | | | | |
| Workflow automation | | | | |
| Business website | | | | |
| Web application | | | | |
| Mobile app | | | | |
| Custom business software | | | | |
| Social media management (monthly) | | | | |
| Content creation | | | | |
| Website / app maintenance (monthly) | | | | |
| AI literacy & prompting training | | | | |
| Coding / software development training | | | | |
| School training programme | | | | |
| Corporate training | | | | |

### 2.2 What affects the price? (Lumi uses this to explain quotes)
Example: Number of pages or features, integrations, content provided by the client, deadline.
Answer:

### ★ 2.3 Is the first consultation free? How long is it, and how is it held?
Example: Yes. A free 30-minute call on Google Meet or WhatsApp.
Answer:

### ★ 2.4 Payment terms
Example: 50% to start, 50% before launch. Bank transfer. Monthly services paid in advance.
Answer:

### 2.5 Accepted payment methods
Example: Bank transfer, Paystack (card), USD transfer for international clients.
Answer:

### 2.6 Revisions, refunds or guarantees
Example: Two rounds of design revisions included. Deposits are non-refundable once work starts.
Answer:

---

## 3. Products: ResultPeak AI and JDSmartLearn AI

Features are already in `src/data/work.ts`. These questions cover what schools ask before buying.

### ★ 3.1 ResultPeak AI pricing
Example: Per student per term: ₦X. Or: one yearly fee per school, depending on student numbers.
If blank: "Pricing depends on the size of your school. Book a demo and the team will send a quote."
Answer:

### ★ 3.2 JDSmartLearn AI pricing
Answer:

### 3.3 Is there a free trial or a pilot for schools?
Example: Yes. A free one-term pilot for one class.
Answer:

### ★ 3.4 What happens after someone requests a demo?
Example: We call within one working day to agree a time, then give a 30-minute online demo.
Answer:

### 3.5 Can schools sign up on their own, or does ilumo set them up?
Answer:

### 3.6 Training and support for schools that sign up
Example: We set up the school and train staff for free. Support by WhatsApp on school days.
Answer:

### 3.7 Data privacy for schools (where student data is stored, who can see it)
Answer:

### 3.8 How many schools use each product? (only real numbers, or leave blank)
Answer:

---

## 4. Projects and support

### 4.1 Do clients own the code, website and accounts when the project ends?
Answer:

### 4.2 Is hosting and domain setup included, or extra?
Answer:

### 4.3 Support after launch (how long, and what is included)
Example: 30 days of free fixes, then an optional monthly maintenance plan.
Answer:

### 4.4 Do you take on small or urgent jobs? What is the shortest timeline?
Answer:

### 4.5 Do you work with clients outside Nigeria?
Answer:

---

## 5. Training

### ★ 5.1 How is training delivered?
Example: Online (live on Zoom), in person in Abuja, or at the client's office or school.
Answer:

### 5.2 Upcoming courses or cohorts (name, date, price, how to register)
Lumi only mentions courses listed here. Remove them once they have passed.
Answer:

### 5.3 Do learners get a certificate?
Answer:

### 5.4 Who are the courses for? Is any experience needed?
Answer:

### 5.5 Group size, and the minimum number of people for corporate or school training
Answer:

---

## 6. Proof and trust

### 6.1 Testimonials you have permission to use (quote, name, role, company)
Answer:

### 6.2 Partners, awards or certifications that can be mentioned
Answer:

---

## 7. How Lumi should behave

### ★ 7.1 When should Lumi hand a conversation to a person?
Example: When the customer asks for a person, is ready to buy, has a complaint, or Lumi cannot
answer after two tries.
Answer:

### ★ 7.2 Who receives handoffs and leads? (names, WhatsApp numbers or emails)
Answer:

### 7.3 What reply time should Lumi promise?
Example: Within 24 hours on working days.
Answer:

### 7.4 Languages Lumi should use
Example: English. Reply in simple Nigerian Pidgin if the customer writes in Pidgin.
Answer:

### 7.5 Topics Lumi must never discuss or promise
Example: Do not discuss competitors. Never promise a delivery date before a consult.
Answer:

---

## 8. Other questions customers often ask you

List real questions you get on WhatsApp, calls or DMs, with the answer you usually give.
This is the most useful section for making Lumi sound like your team.

- Q:
  A:
- Q:
  A:
- Q:
  A:
