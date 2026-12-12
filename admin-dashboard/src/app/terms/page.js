
import Link from 'next/link';

export const metadata = {
  title: 'Terms & Conditions | KaamConnect',
  description:
    'Read the Terms and Conditions governing the use of KaamConnect, including customer and worker responsibilities, bookings, payments, cancellations and account policies.',
  alternates: {
    canonical: '/terms',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const LAST_UPDATED = 'December 12, 2026';
const SUPPORT_EMAIL =
  process.env.NEXT_PUBLIC_SUPPORT_EMAIL || 'support@yourdomain.com';

const sections = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    paragraphs: [
      'Welcome to KaamConnect. These Terms and Conditions govern your access to and use of the KaamConnect website, mobile application, and related services.',
      'By creating an account, accessing the platform, or using any of its services, you agree to these Terms and our Privacy Policy. If you do not agree, please do not use KaamConnect.',
    ],
  },
  {
    id: 'about',
    title: '2. About KaamConnect',
    paragraphs: [
      'KaamConnect is a platform designed to help customers discover and connect with independent service professionals, including electricians, plumbers, carpenters, painters, cleaners, and other service providers.',
      'Unless expressly stated otherwise, KaamConnect acts as a technology platform facilitating connections between customers and service professionals. Service professionals are responsible for the services they independently provide.',
      'A listing, profile, verification indicator, or booking through the platform does not constitute an unconditional guarantee of a service provider’s qualifications, availability, conduct, or work quality.',
    ],
  },
  {
    id: 'eligibility',
    title: '3. Eligibility and Accounts',
    paragraphs: [
      'You must be legally capable of entering into a binding agreement under applicable law to use KaamConnect.',
      'You agree to provide accurate, current, and complete information when registering and to keep your account information updated.',
      'You are responsible for maintaining the confidentiality of your login credentials and for activity conducted through your account. Notify us promptly if you suspect unauthorized access.',
      'You must not create an account using another person’s identity, provide false information, or use the platform for unlawful purposes.',
    ],
  },
  {
    id: 'customers',
    title: '4. Customer Responsibilities',
    paragraphs: [
      'Customers must provide accurate service requirements, booking details, contact information, and work location information.',
      'Customers should review the service professional’s profile, rates, availability, and relevant booking details before confirming a booking.',
      'Customers must treat service professionals respectfully and must not request unlawful, unsafe, or unrelated work.',
      'Customers are responsible for providing reasonable access to the agreed work location and communicating any relevant requirements before work begins.',
    ],
  },
  {
    id: 'workers',
    title: '5. Service Professional Responsibilities',
    paragraphs: [
      'Service professionals must provide accurate profile information, service categories, rates, availability, and any documents requested for verification.',
      'Service professionals are responsible for performing accepted work professionally, lawfully, and with reasonable care.',
      'Service professionals must not misrepresent their qualifications, experience, identity, pricing, or service capabilities.',
      'Service professionals must communicate clearly with customers about the scope of work, agreed rates, additional charges, and any changes to the booking.',
      'Approval or verification by KaamConnect does not replace any licence, registration, qualification, or legal permission required to perform a service.',
    ],
  },
  {
    id: 'bookings',
    title: '6. Bookings and Service Agreements',
    paragraphs: [
      'A booking request is subject to acceptance and confirmation through the platform. A request should not be treated as confirmed until the application indicates that it has been confirmed.',
      'The customer and service professional should review the service category, date, time, duration, work location, agreed rate, and other booking details before proceeding.',
      'The customer and service professional are responsible for agreeing on the actual scope of work. Changes to the scope, price, or schedule should be mutually agreed before additional work is performed.',
      'Booking availability may change, and KaamConnect does not guarantee that every requested service or time slot will be available.',
    ],
  },
  {
    id: 'fees',
    title: '7. Pricing, Platform Fees and Payments',
    paragraphs: [
      'Applicable service rates, estimated totals, platform fees, and payment methods will be displayed in the application where supported.',
      'The final amount payable may depend on the work actually agreed upon and any additional work mutually approved by the customer and service professional.',
      'Platform fees and commission, where applicable, will be communicated through the relevant booking or payment flow.',
      'Online payments, refunds, and payment processing may be subject to the terms of the relevant payment provider and applicable law.',
      'Users must not submit false payment claims or attempt to manipulate payment, commission, or transaction records.',
    ],
  },
  {
    id: 'cancellations',
    title: '8. Cancellations and Refunds',
    paragraphs: [
      'Booking cancellation must be completed through the available application process wherever possible.',
      'Cancellation eligibility, applicable charges, commission adjustments, and refunds depend on the booking status, payment status, displayed cancellation terms, and applicable law.',
      'Where a refund is approved, processing time may depend on the payment method and payment provider.',
      'Users should contact support if a cancellation, payment, or refund issue remains unresolved.',
    ],
  },
  {
    id: 'conduct',
    title: '9. Acceptable Use',
    paragraphs: [
      'You must not use KaamConnect to commit fraud, harass another person, threaten users, share unlawful content, bypass platform security, or interfere with the operation of the service.',
      'You must not scrape, reverse engineer, disrupt, or attempt unauthorized access to the platform or its systems.',
      'You must not misuse another user’s contact details, personal information, verification documents, or booking information.',
      'We may investigate suspected misuse and take appropriate action in accordance with these Terms and applicable law.',
    ],
  },
  {
    id: 'verification',
    title: '10. Verification and User Safety',
    paragraphs: [
      'KaamConnect may request identity, contact, professional, or other supporting documents to review a service professional’s account.',
      'Verification checks may be limited in scope and should not be understood as a guarantee of a person’s conduct, competence, background, or future performance.',
      'Users should exercise reasonable care when arranging or receiving services, including confirming relevant details before work begins.',
      'Report suspected fraud, impersonation, unsafe conduct, or misuse to our support team.',
    ],
  },
  {
    id: 'reviews',
    title: '11. Reviews and User Content',
    paragraphs: [
      'Users may be able to submit ratings, reviews, profile information, and other content through KaamConnect.',
      'You must ensure that content you submit is truthful, relevant, lawful, and based on your genuine experience.',
      'You must not submit fake reviews, defamatory material, threats, discriminatory content, spam, or another person’s private information without authorization.',
      'We may remove or restrict content that violates these Terms or applicable law.',
    ],
  },
  {
    id: 'privacy',
    title: '12. Privacy and Personal Information',
    paragraphs: [
      'Our collection, use, storage, and sharing of personal information are described in our Privacy Policy.',
      'By using KaamConnect, you acknowledge that your information will be handled in accordance with that policy and applicable law.',
      'Please review the Privacy Policy to understand how account details, contact information, location information, booking records, and verification documents may be handled.',
    ],
  },
  {
    id: 'availability',
    title: '13. Platform Availability and Changes',
    paragraphs: [
      'We aim to keep KaamConnect available and functional, but uninterrupted access cannot be guaranteed.',
      'We may update, modify, suspend, or discontinue platform features for operational, security, legal, or business reasons.',
      'We may update these Terms from time to time. The latest version and its effective date will be published on this page.',
    ],
  },
  {
    id: 'suspension',
    title: '14. Account Suspension and Termination',
    paragraphs: [
      'We may restrict, suspend, or terminate access where we reasonably believe an account has violated these Terms, created a safety risk, engaged in fraud, or breached applicable law.',
      'Where appropriate and legally permitted, we may provide notice or an opportunity to respond.',
      'Users may request account deletion through the account deletion facility provided by KaamConnect. Deletion may be subject to identity verification, pending transactions, disputes, and legally required retention.',
      'Uninstalling the application does not itself delete your account or associated information.',
    ],
  },
  {
    id: 'liability',
    title: '15. Disclaimers and Limitation of Liability',
    paragraphs: [
      'To the extent permitted by applicable law, KaamConnect is provided on an as-available basis.',
      'KaamConnect is a platform connecting customers and independent service professionals. We do not independently perform every service arranged through the platform.',
      'We are not responsible for a user’s independent acts, omissions, representations, or performance, except to the extent liability cannot lawfully be excluded.',
      'Nothing in these Terms excludes or limits liability that cannot be excluded or limited under applicable law, including any mandatory consumer rights.',
    ],
  },
  {
    id: 'indemnity',
    title: '16. Indemnity',
    paragraphs: [
      'To the extent permitted by applicable law, you agree to be responsible for losses, claims, or expenses arising directly from your unlawful conduct, fraud, or material violation of these Terms, including misuse of another person’s rights.',
      'This clause does not apply to the extent a claim results from our own negligence, misconduct, or other liability that cannot lawfully be excluded.',
    ],
  },
  {
    id: 'law',
    title: '17. Governing Law and Disputes',
    paragraphs: [
      'These Terms are governed by the laws of India, subject to applicable mandatory legal protections.',
      'If you have a concern or dispute, please contact us first so that we can attempt to resolve it.',
      'Nothing in these Terms limits your right to approach a competent court, consumer forum, or other authority under applicable law.',
    ],
  },
  {
    id: 'contact',
    title: '18. Contact Us',
    paragraphs: [
      'If you have questions about these Terms, bookings, payments, or platform use, contact our support team.',
    ],
  },
];

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-[#F7F7F2] text-[#242424]">
      <section className="border-b border-[#EEEEEE] bg-white">
        <div className="mx-auto max-w-5xl px-5 py-14 sm:px-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#8A6500] hover:text-[#242424]"
          >
            <span aria-hidden="true">←</span>
            Back to Home
          </Link>

          <div className="mt-8 inline-flex rounded-full bg-[#FFF3C4] px-4 py-2 text-sm font-semibold text-[#765700]">
            KaamConnect Legal
          </div>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl">
            Terms &amp; Conditions
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-8 text-[#666666]">
            Please read these Terms carefully before using KaamConnect.
            They explain the rules and responsibilities that apply when
            customers and service professionals use our platform.
          </p>

          <p className="mt-6 text-sm text-[#858585]">
            Last updated: {LAST_UPDATED}
          </p>
        </div>
      </section>

      <div className="mx-auto grid max-w-5xl gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[250px_1fr]">
        <aside className="h-fit rounded-2xl border border-[#EEEEEE] bg-white p-5 lg:sticky lg:top-6">
          <h2 className="mb-4 text-sm font-bold uppercase tracking-wide text-[#858585]">
            On this page
          </h2>

          <nav aria-label="Terms sections" className="space-y-3">
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="block text-sm leading-5 text-[#555555] transition hover:text-[#B78600]"
              >
                {section.title}
              </a>
            ))}
          </nav>
        </aside>

        <article className="rounded-2xl border border-[#EEEEEE] bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-8 rounded-xl border border-[#F3D77A] bg-[#FFF9E8] p-5">
            <h2 className="font-bold text-[#765700]">
              Important information
            </h2>
            <p className="mt-2 text-sm leading-7 text-[#665B3C]">
              KaamConnect helps customers connect with independent service
              professionals. Please review booking details, service rates,
              cancellation terms, and payment information before confirming
              a service.
            </p>
          </div>

          <div className="space-y-9">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                className="scroll-mt-8 border-b border-[#EEEEEE] pb-8 last:border-0 last:pb-0"
              >
                <h2 className="text-xl font-bold tracking-tight">
                  {section.title}
                </h2>

                <div className="mt-4 space-y-4">
                  {section.paragraphs.map((paragraph, index) => (
                    <p
                      key={index}
                      className="text-[15px] leading-8 text-[#626262]"
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {section.id === 'contact' && (
                  <div className="mt-5 rounded-xl bg-[#F7F7F2] p-5">
                    <p className="text-sm font-semibold text-[#242424]">
                      Email support
                    </p>
                    <a
                      href={`mailto:${SUPPORT_EMAIL}`}
                      className="mt-2 inline-block break-all font-semibold text-[#9A7000] hover:underline"
                    >
                      {SUPPORT_EMAIL}
                    </a>
                  </div>
                )}
              </section>
            ))}
          </div>

          <div className="mt-10 rounded-xl bg-[#F7F7F2] p-5">
            <h2 className="font-bold">Related legal information</h2>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-3 text-sm font-semibold">
              <Link
                href="/privacy-policy"
                className="text-[#9A7000] hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                href="/account-deletion"
                className="text-[#9A7000] hover:underline"
              >
                Account Deletion
              </Link>
            </div>
          </div>
        </article>
      </div>

      <footer className="border-t border-[#EEEEEE] bg-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-3 px-5 py-7 text-sm text-[#858585] sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>© {new Date().getFullYear()} KaamConnect. All rights reserved.</p>
          <p>Terms &amp; Conditions</p>
        </div>
      </footer>
    </main>
  );
}
