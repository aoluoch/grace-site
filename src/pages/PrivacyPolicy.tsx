import { Link } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";
import { usePageMeta } from "../hooks/usePageMeta";

function PrivacyPolicy() {
  usePageMeta(
    "Privacy Policy",
    "How Grace Arena Ministries handles personal data.",
  );

  return (
    <>
      <PageHeader
        eyebrow="Ministry policies"
        title="Privacy Policy"
        intro="Effective date: 22 December 2026"
      />
      <article className="container-page py-10 lg:py-14">
        <div className="max-w-3xl space-y-8">
          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              1. Who we are
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Grace Arena Ministries is the data controller for personal data
              collected through this website or when you contact us. Our address
              is Bungoma Road, off Baricho Road, Nairobi, Kenya. You can reach
              us at{" "}
              <span className="font-medium text-navy">
                gracearenakenya@gmail.com
              </span>{" "}
              or on <span className="font-medium text-navy">0759 212574</span>.
            </p>
            <p className="text-base leading-[26px] text-muted">
              This notice explains how we collect and use personal data under
              the Data Protection Act, 2019 (Kenya) and its regulations. Section
              29 of the Act requires us to give you this information. Please
              read it with our{" "}
              <Link
                to="/terms"
                className="font-medium text-navy underline
                  underline-offset-4"
              >
                Terms and Conditions
              </Link>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              2. Principles we follow
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We process personal data in line with section 25 of the Act. We
              collect it lawfully and for clear ministry purposes, we ask only
              for what we need, we take reasonable steps to keep it accurate, we
              keep it only as long as those purposes require, and we protect it
              with access controls. We do not sell personal data, and we do not
              use it for commercial marketing unless you have expressly asked to
              hear from us.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              3. Personal data we collect
            </h2>
            <p className="text-base leading-[26px] text-muted">
              You can read this website without giving us your details.
              Depending on what you choose to do, we may handle the following:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                <span className="font-medium text-navy">Account data.</span>{" "}
                Your name, email address, and, if you add them, your phone
                number, preferred location and communication choices. Your
                password is stored only as a secure hash, which we cannot read.
              </li>
              <li>
                <span className="font-medium text-navy">Form data.</span> The
                details you send through prayer requests, counselling requests,
                appointments, testimonies, membership applications, planned
                visits, event registration and newsletter sign-up.
              </li>
              <li>
                <span className="font-medium text-navy">Shop orders.</span>{" "}
                Your name, email, phone number, delivery address, any delivery notes, what you bought and the payment’s status. If you save an address, a wishlist or a review, we keep those too. An approved review is shown with your first name. If you are signed in, the order also appears in your account.
              </li>
              <li>
                <span className="font-medium text-navy">Online gifts.</span>{" "}
                Your name, email, the fund, the amount and the payment’s status. A gift can suggest religious belief, so only the finance team and super administrators can see it. If you ask us to, we leave your name and email out of the ministry’s giving reports.
              </li>
              <li>
                <span className="font-medium text-navy">
                  Messages and calls.
                </span>{" "}
                If you email or call us, we receive your email address or phone
                number and whatever you choose to tell us.
              </li>
              <li>
                <span className="font-medium text-navy">
                  Sensitive personal data.
                </span>{" "}
                Prayer requests, testimonies, counselling requests and ministry
                participation can reveal religious belief, or information about
                health, family, or marital circumstances. This can be sensitive
                personal data under section 2 of the Act. Please share only what
                you want us to know.
              </li>
              <li>
                <span className="font-medium text-navy">
                  Security and technical data.
                </span>{" "}
                Our website host receives your IP address and browser type when
                a page loads. When you send a form or start a payment, we keep a
                scrambled code made from your IP address for up to about two days,
                to limit abuse. Staff access to private records is logged. A provider of
                embedded media receives technical data when you choose to load
                that media.
              </li>
              <li>
                <span className="font-medium text-navy">
                  Earlier accounts and submissions.
                </span>{" "}
                Earlier versions of this website offered accounts and forms
                through another provider. We may still hold the details people
                gave us there. They were not moved to this website.
              </li>
            </ul>
            <p className="text-base leading-[26px] text-muted">
              If you agreed to receive announcements, we send them by email. Each message has a link that
              stops them without signing in. Staff who send announcements see
              how many people will receive them, never the list of addresses.
              We keep a record of who received each announcement for 180 days,
              then delete the addresses and keep only the totals. Orders,
              bookings and prayer requests never sign you up. If you
              unsubscribe, we keep your address on a “do not send” list so that
              we respect your choice.
            </p>
            <p className="text-base leading-[26px] text-muted">
              We also email you about things you do here, such as a receipt for a
              gift, updates on an order, or a confirmation of a form or
              appointment. These are not announcements. They give a reference
              but never repeat what you wrote in a prayer or counselling
              request. We delete our copy of these emails after 90 days.
            </p>
            <p className="text-base leading-[26px] text-muted">
              Online payments are made on Paystack’s own page. We receive a
              reference, the amount, the method and whether it succeeded. We
              never receive your card number or M-Pesa PIN. The other payment
              details on the giving page are used directly with those channels,
              under their own privacy notices.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              4. Why we use it, and whether you must provide it
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Giving us your details is voluntary. If you do not provide what a
              form asks for, we may not be able to create the account, reserve
              your place or respond to you. We do not collect this data because
              a law forces you to give it to us.
            </p>
            <p className="text-base leading-[26px] text-muted">
              We rely on the grounds in sections 30 and 45 of the Act:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                Your consent, given when you create an account, tick the consent
                box on a form or contact us, including consent to handle
                sensitive personal data you choose to include. For earlier
                accounts and submissions, this is the consent you gave at that
                time.
              </li>
              <li>
                Steps you ask us to take, such as booking an appointment,
                registering you for an event, delivering an order, taking a gift
                or responding to a request.
              </li>
              <li>
                The legitimate activities of Grace Arena Ministries as a
                religious body, for people who are members or in regular contact
                with us, with safeguards that keep prayer and care requests
                inside the ministry unless you consent to wider sharing.
              </li>
              <li>
                Our legitimate interest in keeping the website secure, and any
                legal duty that requires us to keep or disclose a record.
              </li>
            </ul>
            <p className="text-base leading-[26px] text-muted">
              We use the data to run your account, respond to you, manage
              appointments and events, deliver orders, keep payment records, send the updates you asked for, and
              protect the website from misuse. We publish a testimony only if
              you agreed to publication and the ministry approved it, and
              without your name if you asked for that. We do not make decisions
              about you by automated processing alone.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              5. Who receives it, including transfers outside Kenya
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Access inside the ministry is limited by role. The prayer team can
              open prayer and counselling requests, testimonies and
              appointments. Staff who manage content and events can open
              testimonies, membership applications, planned visits and event
              registrations. The shop team can open orders. The finance team can
              see gifts and payment records. The communications team can send
              announcements but cannot see who receives them. A small number of
              super administrators, who manage staff access, can open all of
              these. Staff must use two-step sign-in. We record each time staff
              open a request, appointment, order or event attendee list, or
              export payment records.
            </p>
            <p className="text-base leading-[26px] text-muted">
              We also use service providers:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                <span className="font-medium text-navy">Supabase,</span> which
                stores accounts, form submissions, appointments, event
                registrations, orders and gift records in the European Union (Ireland).
              </li>
              <li>
                <span className="font-medium text-navy">Vercel,</span> our
                website host, which delivers these pages to your browser.
              </li>
              <li>
                <span className="font-medium text-navy">Cloudflare,</span> which runs the security check on our forms, sign-in, checkout and
                online giving, to tell people from automated programs. It
                receives your IP address and technical details about your browser.
              </li>
              <li>
                <span className="font-medium text-navy">
                  Email and phone providers,
                </span>{" "}
                which carry messages and calls. Our email address is provided by
                Google.
              </li>
              <li>
                <span className="font-medium text-navy">Contentful,</span> which
                hosts published website content. It does not receive your
                account or form submissions.
              </li>
              <li>
                <span className="font-medium text-navy">Appwrite,</span> which
                stores accounts and submissions from earlier versions of this
                website in the European Union (Frankfurt, Germany). This website
                does not send it any data.
              </li>
              <li>
                <span className="font-medium text-navy">Paystack,</span>{" "}
                which takes online payments. It receives your email address, the amount and the payment details you enter on its page.
              </li>
              <li>
                <span className="font-medium text-navy">Resend,</span>{" "}
                which delivers our emails, including announcements, receipts, order updates, confirmations and account messages. It receives your email address and the message.
              </li>
              <li>
                <span className="font-medium text-navy">Delivery companies,</span>{" "}
                which receive the name, phone number and address needed to deliver your order.
              </li>
              <li>
                Other payment channels named on the giving page, if you choose to give
                through them.
              </li>
              <li>
                A public authority or other person when Kenyan law or a court
                order requires disclosure.
              </li>
            </ul>
            <p className="text-base leading-[26px] text-muted">
              Storing data with these providers is a transfer outside Kenya
              under sections 48 and 49 of the Act. Where the data is sensitive,
              we rely on your consent when you send it, together with the
              safeguards those providers apply. Some pages include media from
              YouTube, Instagram, or TikTok. It loads only when you select it,
              and that provider may then receive technical information such as
              your IP address under its own policies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              6. Cookies and sign-in
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We do not use advertising or tracking cookies. When you sign in,
              your browser stores what is needed to keep you signed in and the
              time of your last activity. To protect your account, we sign you
              out after 30 minutes without activity. Your browser also keeps
              your shopping cart, and a code for each recent payment you start
              so that only you can see its result. Cloudflare’s security check
              may store what it needs to work. Embedded media may set cookies under the provider’s own
              policies once you choose to load it.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              7. How long we keep personal data
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We keep personal data only for as long as the purpose requires, in
              line with section 39 of the Act. Account data stays while your
              account is open. Order, gift and payment records are kept for as
              long as tax and accounting law requires, even if you close your
              account. A message or request, including one sent through
              an earlier version of this website, is kept while we are
              responding and for a limited period afterwards so we can follow up
              and keep a ministry record. We then delete it or remove the
              details that identify you, unless a longer period is required for
              a legal claim, a legal duty, or a record you have asked us to
              keep. You may ask us to delete data that is no longer needed,
              including an account you created on an earlier version of this
              website.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              8. Security and personal data breaches
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We use technical and organisational measures under sections 41 and
              42 of the Act. Passwords are hashed, connections to this website are encrypted,
              prayer, counselling and contact details are stored apart from
              public content, private records can be opened only by staff whose
              role allows it, and staff access is logged. No
              online service can promise absolute security.
            </p>
            <p className="text-base leading-[26px] text-muted">
              If personal data is accessed by an unauthorised person and there
              is a real risk of harm, we will notify the Office of the Data
              Protection Commissioner without delay, within 72 hours of becoming
              aware, and we will write to affected people where section 43 of
              the Act requires it.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              9. Your rights
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Under the Act you have the right to:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                Be informed of the use of your personal data (section 26).
              </li>
              <li>
                Access personal data we hold about you, and receive a copy in a
                commonly used format where section 38 applies. We will respond
                within 30 days, or tell you if a complex request needs more
                time.
              </li>
              <li>
                Correct false or misleading data, and ask us to delete false or
                misleading data (sections 26 and 40).
              </li>
              <li>
                Object to processing, and ask us to restrict it while an
                objection or correction is considered (sections 34 and 36).
              </li>
              <li>
                Withdraw consent at any time. Withdrawal does not undo
                processing that was already lawful. If you withdraw consent for
                a request, we will stop using it for that purpose unless the law
                requires us to keep it.
              </li>
              <li>
                Not be subject to a decision based solely on automated
                processing that produces a legal effect or significantly affects
                you (section 35). We do not make such decisions.
              </li>
            </ul>
            <p className="text-base leading-[26px] text-muted">
              You can correct your name, phone number, saved addresses and
              communication choices in your account. To use any other right,
              including closing your account, write to
              gracearenakenya@gmail.com. We
              may ask for information to confirm it is your request. You may
              also lodge a complaint with the Office of the Data Protection
              Commissioner under section 56 of the Act, through{" "}
              <a
                href="https://www.odpc.go.ke"
                className="font-medium text-navy underline
                  underline-offset-4"
                target="_blank"
                rel="noreferrer"
              >
                www.odpc.go.ke
              </a>
              .
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              10. Children
            </h2>
            <p className="text-base leading-[26px] text-muted">
              A child is a person under 18. This website is directed at adults,
              and accounts and forms are for people aged 18 and over. We do not
              knowingly process a child’s personal data unless a parent or
              guardian has consented and the processing protects the child’s
              best interests, as required by section 33 of the Act. If you
              believe we hold a child’s data without that authority, contact us
              and we will delete it.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              11. Links to other sites
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Links to social media, maps, or payment providers leave this
              website. Those organisations are separate data controllers and
              their notices apply once you use their services.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              12. Changes to this notice
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We will post any change on this page and change the effective
              date. If a change affects sensitive personal data in a new way, we
              will ask for consent before using your data for that new purpose.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              13. Contact
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Data protection questions and requests go to Grace Arena
              Ministries, Bungoma Road, off Baricho Road, Nairobi, at{" "}
              <span className="font-medium text-navy">
                gracearenakenya@gmail.com
              </span>{" "}
              or <span className="font-medium text-navy">0759 212574</span>.
            </p>
          </section>
        </div>
      </article>
    </>
  );
}

export default PrivacyPolicy;
