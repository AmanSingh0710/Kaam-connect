
const SUPPORT_EMAIL = process.env.KAAMCONNECT_SUPPORT_EMAIL || "aman9628singh@gmail.com";

export const metadata = {
  title: "Account Deletion | KaamConnect",
  description:
    "Learn how to request deletion of your KaamConnect account and associated personal information.",
  alternates: {
    canonical: "/account-deletion",
  },
};

export default function AccountDeletionPage() {
  const subject = encodeURIComponent("KaamConnect Account Deletion Request");

  const body = encodeURIComponent(
    "Hello KaamConnect Support,\n\n" +
    "I would like to request deletion of my KaamConnect account.\n\n" +
    "Registered mobile number: \n" +
    "Registered email (if applicable): \n" +
    "Account type (Customer/Worker): \n\n" +
    "I confirm that I am the account owner.\n\n" +
    "Please provide the next steps for verifying my request.\n\n" +
    "Thank you."
  );

  const emailLink = SUPPORT_EMAIL
    ? `mailto:${SUPPORT_EMAIL}?subject=${subject}&body=${body}`
    : null;

  return (
    <main className="min-h-screen bg-[#F7F7F2] text-[#242424]">
      <header className="border-b border-[#EEEEEE] bg-white">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-5 py-5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FFC928] text-xl font-black">
            K
          </div>
          <div>
            <h1 className="text-xl font-extrabold">KaamConnect</h1>
            <p className="text-xs text-gray-500">Account Management</p>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-5 py-12">
        <div className="rounded-3xl border border-[#EEEEEE] bg-white p-6 shadow-sm sm:p-10">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF4CC] text-3xl">
            <span aria-hidden="true">👤</span>
          </div>

          <h2 className="mt-6 text-3xl font-extrabold">
            Account Deletion
          </h2>

          <p className="mt-4 leading-8 text-gray-600">
            KaamConnect users can request deletion of their accounts and
            associated personal information. This page explains the
            account deletion request process for both Customers and Workers.
          </p>

          <section className="mt-9 rounded-2xl bg-[#FFF9E6] p-6">
            <h3 className="text-lg font-bold">
              How to request account deletion
            </h3>

            <ol className="mt-5 list-decimal space-y-4 pl-5 text-sm leading-7 text-gray-700">
              <li>
                Open the email request link below.
              </li>
              <li>
                Enter the mobile number registered with your KaamConnect account.
              </li>
              <li>
                Mention whether your account is a Customer or Worker account.
              </li>
              <li>
                Submit the request from an email address you can access.
              </li>
              <li>
                Our support team will explain the account ownership
                verification process before processing the request.
              </li>
            </ol>

            {emailLink ? (
              <a
                href={emailLink}
                className="mt-7 inline-flex w-full items-center justify-center rounded-xl bg-[#FFC928] px-5 py-4 text-center font-bold text-[#242424] transition hover:bg-[#E5AD00]"
              >
                Request Account Deletion →
              </a>
            ) : (
              <p className="mt-6 rounded-xl bg-white p-4 text-sm text-red-600">
                Account deletion contact email has not been configured yet.
                Please contact the application developer.
              </p>
            )}
          </section>

          <section className="mt-9">
            <h3 className="text-lg font-bold">
              What information will be deleted?
            </h3>

            <p className="mt-3 text-sm leading-7 text-gray-600">
              After a verified deletion request is processed, personal
              account information, profile information and associated
              personal data will be deleted or anonymised as applicable.
              Worker verification documents and uploaded personal files
              will also be addressed according to the applicable retention
              requirements.
            </p>
          </section>

          <section className="mt-8">
            <h3 className="text-lg font-bold">
              What information may be retained?
            </h3>

            <p className="mt-3 text-sm leading-7 text-gray-600">
              Certain booking, transaction, fraud prevention, dispute
              resolution and legal records may need to be retained where
              required or permitted by applicable law. Any retained
              information will be restricted to the relevant purpose and
              retention period.
            </p>
          </section>

          <section className="mt-8">
            <h3 className="text-lg font-bold">
              Important information
            </h3>

            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-7 text-gray-600">
              <li>Uninstalling the app does not delete your account.</li>
              <li>Account ownership verification may be required.</li>
              <li>Account deletion may be irreversible.</li>
              <li>Deleting your account does not automatically cancel an active booking.</li>
            </ul>
          </section>

          <section className="mt-9 rounded-2xl border border-[#EEEEEE] p-6">
            <h3 className="font-bold">Need help?</h3>
            <p className="mt-2 text-sm text-gray-600">
              Contact KaamConnect support for account deletion questions.
            </p>

            {SUPPORT_EMAIL && (
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="mt-3 inline-block font-semibold text-[#A47700] underline"
              >
                {SUPPORT_EMAIL}
              </a>
            )}
          </section>

          <div className="mt-9 border-t border-gray-100 pt-6 text-center text-xs text-gray-500">
            © {new Date().getFullYear()} KaamConnect. All rights reserved.
            <div className="mt-3">
              <a href="/privacy-policy" className="font-semibold underline">
                Privacy Policy
              </a>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
