
const SUPPORT_EMAIL = process.env.KAAMCONNECT_SUPPORT_EMAIL || "aman9628singh@gmail.com";

export const metadata = {
  title: "Privacy Policy | KaamConnect",
  description:
    "Read the KaamConnect Privacy Policy to understand how we collect, use, protect and manage your personal information.",
  alternates: {
    canonical: "/privacy-policy",
  },
};

const sections = [
  {
    title: "1. Introduction",
    paragraphs: [
      "KaamConnect is a local services marketplace that connects customers with skilled workers, including electricians, plumbers, carpenters, painters, cleaners and other service professionals.",
      "This Privacy Policy explains how KaamConnect collects, uses, stores, protects and shares personal information when you use our mobile application and related services.",
    ],
  },
  {
    title: "2. Information We Collect",
    paragraphs: [
      "Account information: Name, mobile phone number, optional email address, account role (Customer or Worker) and profile information.",
      "Location information: Device location, when permission is granted, to identify nearby workers and support location-based services.",
      "Worker information: Professional skills, service categories, profile photographs and identity verification documents submitted for worker verification.",
      "Booking information: Customer and worker identifiers, service category, booking date, time, service address and booking status.",
      "Technical information: Device information, application version, diagnostic information, security logs and notification identifiers where collected.",
    ],
  },
  {
    title: "3. How We Use Information",
    paragraphs: [
      "We use personal information to create accounts, authenticate users, connect customers with workers, manage bookings, verify worker profiles, send service-related notifications, provide customer support, prevent fraud and improve application functionality.",
    ],
  },
  {
    title: "4. Location Permissions",
    paragraphs: [
      "KaamConnect may request foreground location permission to find nearby service professionals and display relevant workers in your area.",
      "Location access is subject to your device permissions. You can disable location access through your device settings. Some location-based features may then become unavailable.",
      "If a feature involving live location sharing is introduced, its purpose and sharing arrangements will be disclosed before it is used.",
    ],
  },
  {
    title: "5. Sharing of Information",
    paragraphs: [
      "Relevant booking information may be shared between customers and workers to facilitate requested services.",
      "Authorised administrators may access information necessary for account management, worker verification, customer support and security.",
      "Information may also be processed by service providers supporting hosting, databases, authentication, notifications and other application operations.",
      "We may disclose information where required by applicable law or a valid legal process.",
    ],
  },
  {
    title: "6. Data Storage and Security",
    paragraphs: [
      "KaamConnect uses reasonable technical and organisational security measures, including authentication controls, restricted administrative access and protected server communication.",
      "Worker verification documents are handled through restricted-access storage and authorised verification processes.",
      "No internet-based service can guarantee absolute security.",
    ],
  },
  {
    title: "7. Data Retention",
    paragraphs: [
      "Personal information is retained only for as long as necessary for service delivery, account management, dispute resolution, security and applicable legal obligations.",
      "Some booking, financial, security or legal records may need to be retained where required or permitted by law.",
    ],
  },
  {
    title: "8. Account and Data Deletion",
    paragraphs: [
      "Users may request deletion of their KaamConnect accounts and associated personal information.",
      "Please visit our Account Deletion page for instructions and the available deletion request process.",
      "Uninstalling the mobile application does not automatically delete an account.",
      "Information that must be retained for legal or regulatory purposes will be handled according to applicable requirements.",
    ],
    link: { href: "/account-deletion", label: "Visit Account Deletion" },
  },
  {
    title: "9. Children's Privacy",
    paragraphs: [
      "KaamConnect is intended for adults aged 18 and above. We do not knowingly collect personal information from children under 18. If we become aware of such collection, we will take appropriate action under applicable law.",
    ],
  },
  {
    title: "10. Third-Party Services",
    paragraphs: [
      "KaamConnect may use third-party infrastructure, database, authentication, OTP, notification, mapping and payment services, depending on the features enabled.",
      "Third-party providers process information according to their respective privacy policies and applicable contractual obligations.",
    ],
  },
  {
    title: "11. Your Privacy Rights",
    paragraphs: [
      "Subject to applicable law, users may request access to their personal information, correction of inaccurate information, withdrawal of optional permissions and deletion of their accounts.",
      "Users may contact our support team regarding privacy questions or complaints.",
    ],
  },
  {
    title: "12. Changes to This Policy",
    paragraphs: [
      "We may update this Privacy Policy when our services, data practices or legal requirements change. The latest version will be published on this page with an updated date.",
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen bg-[#F7F7F2] text-[#242424]">
      <header className="border-b border-[#EEEEEE] bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFC928] text-xl font-black">
            K
          </div>
          <div>
            <h1 className="text-xl font-extrabold">KaamConnect</h1>
            <p className="text-xs text-gray-500">Privacy & Trust</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-4xl px-5 py-12">
        <div className="rounded-3xl border border-[#EEEEEE] bg-white p-6 shadow-sm sm:p-10">
          <span className="inline-block rounded-full bg-[#FFF4CC] px-4 py-2 text-xs font-bold text-[#8A6500]">
            LEGAL INFORMATION
          </span>

          <h2 className="mt-5 text-3xl font-extrabold sm:text-4xl">
            Privacy Policy
          </h2>

          <p className="mt-3 text-sm text-gray-500">
            Last updated: December 12, 2026
          </p>

          <p className="mt-6 leading-8 text-gray-600">
            Your privacy matters to us. This policy explains how KaamConnect
            handles your personal information when you use our services.
          </p>

          <div className="mt-9 space-y-9">
            {sections.map((section) => (
              <section key={section.title} id={section.title.split(".")[0]}>
                <h3 className="text-lg font-bold">{section.title}</h3>

                {section.paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className="mt-3 text-sm leading-7 text-gray-600"
                  >
                    {paragraph}
                  </p>
                ))}

                {section.link && (
                  <a
                    href={section.link.href}
                    className="mt-3 inline-block font-semibold text-[#A47700] underline"
                  >
                    {section.link.label} →
                  </a>
                )}
              </section>
            ))}
          </div>

          <section className="mt-10 rounded-2xl bg-[#FFF9E6] p-6">
            <h3 className="font-bold">13. Contact Us</h3>
            <p className="mt-3 text-sm leading-7 text-gray-600">
              For privacy questions, data requests or complaints, contact
              the KaamConnect support team.
            </p>
            {SUPPORT_EMAIL ? (
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-3 inline-block font-bold text-[#8A6500] underline"
              >
                {SUPPORT_EMAIL}
              </a>
            ) : (
              <p className="mt-3 text-sm text-red-600">
                Support email will be published here.
              </p>
            )}
          </section>
        </div>

        <footer className="py-8 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} KaamConnect. All rights reserved.
          <div className="mt-3 flex justify-center gap-5">
            <a href="/privacy-policy" className="underline">
              Privacy Policy
            </a>
            <a href="/account-deletion" className="underline">
              Account Deletion
            </a>
          </div>
        </footer>
      </div>
    </main>
  );
}
