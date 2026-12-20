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
        intro="Effective date: 20 December 2026"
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
              This website does not have user accounts or online forms, so you
              can read it without giving us your name or contact details. We may
              still handle the following:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                <span className="font-medium text-navy">
                  Messages and calls.
                </span>{" "}
                If you email or call us using the details on this website, we
                receive your email address or phone number and whatever you
                choose to tell us.
              </li>
              <li>
                <span className="font-medium text-navy">
                  Sensitive personal data.
                </span>{" "}
                A prayer need, testimony, or request for professional help can
                reveal religious belief, or information about health, family, or
                marital circumstances. This can be sensitive personal data under
                section 2 of the Act. Please share only what you want us to
                know.
              </li>
              <li>
                <span className="font-medium text-navy">Technical data.</span>{" "}
                Our website host receives technical information such as your IP
                address and browser type when a page loads. A provider of
                embedded media receives it when you choose to load that media.
              </li>
              <li>
                <span className="font-medium text-navy">
                  Earlier accounts and submissions.
                </span>{" "}
                Earlier versions of this website offered member accounts and
                online forms. We may still hold the account details, such as
                name and email address, and the submissions people sent us
                through them.
              </li>
            </ul>
            <p className="text-base leading-[26px] text-muted">
              Giving instructions on this website are payment details you use
              with the listed channels. Those channels receive what you submit
              to them under their own privacy notices. We do not collect card
              numbers on this website.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              4. Why we use it, and whether you must provide it
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Contacting us is voluntary. If you do not give us a way to reach
              you, we may not be able to respond. We do not collect this data
              because a law forces you to give it to us.
            </p>
            <p className="text-base leading-[26px] text-muted">
              We rely on the grounds in sections 30 and 45 of the Act:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                Your consent, given when you choose to contact us, including
                consent to handle sensitive personal data you choose to include.
                For earlier accounts and submissions, this is the consent you
                gave at that time.
              </li>
              <li>
                Steps you ask us to take, such as responding to an enquiry or a
                request for professional help.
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
              We use the data to respond to you, follow up on requests you have
              made, publish a testimony only when you have allowed that use, and
              protect the website from misuse. We do not make decisions about
              you by automated processing alone.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              5. Who receives it, including transfers outside Kenya
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Access inside the ministry is limited to the people who need the
              information to respond to you, such as authorized administrators
              and, for professional help requests, the professional care team.
            </p>
            <p className="text-base leading-[26px] text-muted">
              We also use service providers:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                <span className="font-medium text-navy">
                  Email and phone providers,
                </span>{" "}
                which carry the messages and calls you send us. Our email
                address is provided by Google.
              </li>
              <li>
                <span className="font-medium text-navy">Our website host,</span>{" "}
                which delivers these pages to your browser.
              </li>
              <li>
                <span className="font-medium text-navy">Contentful,</span> which
                hosts published website content. It does not receive your
                messages to us.
              </li>
              <li>
                <span className="font-medium text-navy">Appwrite,</span> which
                stores the accounts and form submissions from earlier versions
                of this website in the European Union (Frankfurt, Germany). This
                website no longer sends it any data.
              </li>
              <li>
                Payment channels named on the giving page, if you choose to give
                through them.
              </li>
              <li>
                A public authority or other person when Kenyan law or a court
                order requires disclosure.
              </li>
            </ul>
            <p className="text-base leading-[26px] text-muted">
              Some of these providers store or handle data outside Kenya, which
              is a transfer under sections 48 and 49 of the Act. Where the data
              is sensitive, we rely on your consent when you send it, together
              with the safeguards those providers apply. Some pages include
              embedded media from YouTube, Instagram, or TikTok. It loads only
              when you select it, and that provider may then receive technical
              information such as your IP address under their own policies.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">6. Cookies</h2>
            <p className="text-base leading-[26px] text-muted">
              This website does not have a sign-in and does not set its own
              cookies. Embedded media from providers such as YouTube, Instagram,
              or TikTok may set cookies under their own policies. You can block
              cookies in your browser and still read this website, although some
              embedded media may not play.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              7. How long we keep personal data
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We keep personal data only for as long as the purpose requires, in
              line with section 39 of the Act. A message or request, including
              one sent through an earlier version of this website, is kept while
              we are responding and for a limited period afterwards so we can
              follow up and keep a ministry record. We then delete it or remove
              the details that identify you, unless a longer period is required
              for a legal claim, a legal duty, or a record you have asked us to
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
              42 of the Act. Access to messages, and to accounts and submissions
              from earlier versions of this website, is restricted to the people
              who need it. No online service can promise absolute security.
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
              Write to gracearenakenya@gmail.com to exercise these rights. We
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
              A child is a person under 18. This website is directed at adults.
              We do not knowingly process a child’s personal data unless a
              parent or guardian has consented and the processing protects the
              child’s best interests, as required by section 33 of the Act. If
              you believe we hold a child’s data without that authority, contact
              us and we will delete it.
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
