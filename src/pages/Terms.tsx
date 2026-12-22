import { Link } from "react-router-dom";
import { PageHeader } from "../components/ui/PageHeader";
import { usePageMeta } from "../hooks/usePageMeta";

function Terms() {
  usePageMeta(
    "Terms and Conditions",
    "Terms for using the Grace Arena Ministries website.",
  );

  return (
    <>
      <PageHeader
        eyebrow="Ministry policies"
        title="Terms and Conditions"
        intro="Effective date: 22 December 2026"
      />
      <article className="container-page py-10 lg:py-14">
        <div className="max-w-3xl space-y-8">
          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              1. Agreement
            </h2>
            <p className="text-base leading-[26px] text-muted">
              These Terms and Conditions govern your use of the Grace Arena
              Ministries website, including accounts, forms, appointments, event
              registration, the GAM Shop and online giving. By using the website or creating an account,
              you agree to these Terms and to our{" "}
              <Link
                to="/privacy-policy"
                className="font-medium text-navy underline
                  underline-offset-4"
              >
                Privacy Policy
              </Link>
              . If you do not agree, please do not use the website.
            </p>
            <p className="text-base leading-[26px] text-muted">
              The Terms are governed by the laws of the Republic of Kenya,
              including the Data Protection Act, 2019. Nothing in these Terms
              limits a right that the Act, or any other Kenyan law, does not
              allow us to limit.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              2. Who may use the website
            </h2>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                Anyone may read this website. Accounts and forms are for people
                aged 18 and over. Under the Data Protection Act, a person under
                18 is a child, and we do not knowingly collect a child’s
                personal data unless a parent or guardian consents.
              </li>
              <li>
                If you send us information about another person, including a
                child, you confirm that you have authority to do so and, where
                the law requires it, that person’s consent or a parent or
                guardian’s consent.
              </li>
              <li>
                You agree to give accurate information and to keep your password
                confidential. Tell us promptly if you believe someone else has
                used your account.
              </li>
              <li>
                Each email address can have one account. We sign you out after 30
                minutes without activity, to protect your account.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              3. The services
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We provide ministry information and online features such as prayer
              and counselling requests, appointments, testimonies, membership
              applications, event registration, saved media, newsletters and announcements, the
              GAM Shop and online giving. We
              may add, change, or discontinue a feature. Availability can be
              interrupted for maintenance or circumstances outside our control.
            </p>
            <p className="text-base leading-[26px] text-muted">
              Announcements by email are sent only if you agreed to
              them, and you can stop them at any time with the link in each
              message or in your profile. Messages about your own orders,
              bookings and requests are not announcements.
            </p>
            <p className="text-base leading-[26px] text-muted">
              Please cancel an appointment or event registration you cannot
              attend, so someone else can use the place. The ministry may need
              to change or cancel an appointment or event, and will update your
              account when it does.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              4. Your personal data
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Grace Arena Ministries is the data controller for personal data
              you send us. The Privacy Policy states what we collect, why we
              collect it, the fact that supply is voluntary, who receives it,
              and your rights under sections 26, 34, 35, 36, 38, and 40 of the
              Data Protection Act.
            </p>
            <p className="text-base leading-[26px] text-muted">
              When you send a form, create an account or contact us, you consent
              to our using that information for the purpose you gave it. Prayer,
              testimony, and professional help requests may include sensitive
              personal data, such as religious belief or information about
              health or family circumstances. By sending that request you
              consent to our handling it for that purpose, including by service
              providers outside Kenya, as described in the Privacy Policy. You
              may withdraw consent by contacting us. Withdrawal does not affect
              processing that was already lawful.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              5. Acceptable use
            </h2>
            <p className="text-base leading-[26px] text-muted">
              You agree not to:
            </p>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                Break Kenyan law, or send us unlawful, abusive, harassing, or
                misleading content.
              </li>
              <li>
                Send us another person’s personal data without authority, or use
                personal data from this website for your own commercial purpose.
              </li>
              <li>
                Attempt to access an account, record, or system you are not
                allowed to use, or interfere with the website.
              </li>
              <li>Introduce malicious code.</li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              6. Messages you send us
            </h2>
            <p className="text-base leading-[26px] text-muted">
              You are responsible for what you send us. This section also covers
              submissions made through earlier versions of this website. A
              testimony may be shared for ministry purposes when you have agreed
              to that use. Prayer requests, personal messages, and professional
              help requests are kept for the ministry team that needs them to
              respond. They are not published on the website. You can ask us to
              correct or delete what you sent as described in the Privacy
              Policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              7. Professional care
            </h2>
            <p className="text-base leading-[26px] text-muted">
              A counselling request or appointment lets the care team contact
              you about the support you asked for. You can also call them on the
              phone numbers on this website, or speak with them after service.
              Professional care is a confidential ministry service. It is not an
              emergency service and it is not a substitute for medical care,
              crisis services, or advice from a qualified professional. If you
              or someone else is in immediate danger, contact local emergency
              services. Health-related details you choose to share are treated
              as sensitive personal data and are limited to the care team and
              authorized ministry administrators.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">8. Giving</h2>
            <p className="text-base leading-[26px] text-muted">
              Giving is voluntary. Online gifts are one-time payments taken by
              Paystack. You can also give through the other channels listed on
              the giving page, under those channels’ own terms. We
              email a receipt once Paystack confirms the payment. If the amount
              we receive does not match the amount you chose, we check it before
              we record the gift as paid. A gift is generally not refundable, except where Kenyan law requires a
              refund or the gift was taken in clear error. Contact us if you
              believe a gift was made in error.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              9. Shop orders
            </h2>
            <ul className="list-disc space-y-1 pl-6 text-base leading-[26px] text-muted">
              <li>
                Prices are in Kenyan shillings. Delivery, VAT and the total are
                shown before you pay.
              </li>
              <li>
                Items are held for 30 minutes after you go to payment. Your
                order is accepted once Paystack confirms that you paid the full
                amount. If the amount does not match, we check it and contact you
                before we prepare the order.
              </li>
              <li>
                If an item is no longer available after you have paid, we will
                contact you to offer a replacement or a refund.
              </li>
              <li>
                If we cancel an order you have paid for, or your payment arrives
                after the order was cancelled, we refund you to the payment
                method you used.
              </li>
              <li>
                Delivery and returns follow our{" "}
                <Link
                  to="/shop/policies"
                  className="font-medium text-navy underline
                    underline-offset-4"
                >
                  delivery and returns policy
                </Link>
                . This does not limit your rights under the Consumer Protection
                Act, 2012.
              </li>
              <li>
                Only people who bought an item can review it. We check reviews
                before they appear, and may decline one that is abusive,
                unlawful or not about the item.
              </li>
            </ul>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              10. Intellectual property
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Text, graphics, logos, sermons, and other media on this website
              belong to Grace Arena Ministries or its licensors and are
              protected by Kenyan copyright and related laws. You may share a
              link for personal ministry use. You may not copy the content for a
              commercial purpose without our permission.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              11. Other services
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We use service providers to host the website and its data, and we
              link to social media and payment services. Their terms apply when
              you use their services. We are not responsible for their content.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              12. Ministry content
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Sermons, prayer, and other ministry content are offered for
              spiritual encouragement. They are not medical, legal, financial,
              or psychological advice. We do not promise that the website will
              always be available or free of errors.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              13. Liability
            </h2>
            <p className="text-base leading-[26px] text-muted">
              To the extent Kenyan law allows, Grace Arena Ministries is not
              liable for indirect or consequential loss arising from your use of
              the website. This section does not exclude liability for fraud,
              for harm caused by negligence where the law does not allow
              exclusion, or for a duty owed to you under the Data Protection
              Act.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              14. Suspension and closing an account
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We may suspend or close an account that breaks these Terms or
              misuses the website. You may ask us to close your account,
              including one created on an earlier version of this website. We
              will delete or return personal data we no longer need, subject to
              any record the law requires us to keep.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              15. Changes
            </h2>
            <p className="text-base leading-[26px] text-muted">
              We may update these Terms by posting the new version on this page
              with a new effective date. If you continue to use the website
              after that date, you accept the updated Terms. A change to how we
              use personal data is also covered by the Privacy Policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="font-serif text-[26px] leading-tight">
              16. Complaints and disputes
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Please contact us first so we can try to resolve a concern.
              Disputes about these Terms are subject to the laws of Kenya and to
              the Kenyan courts. A complaint about personal data may also be
              made to the Office of the Data Protection Commissioner under
              section 56 of the Data Protection Act, through{" "}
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
              17. Contact
            </h2>
            <p className="text-base leading-[26px] text-muted">
              Grace Arena Ministries, Bungoma Road, off Baricho Road, Nairobi,
              Kenya. Email{" "}
              <span className="font-medium text-navy">
                gracearenakenya@gmail.com
              </span>{" "}
              or call <span className="font-medium text-navy">0759 212574</span>
              .
            </p>
          </section>
        </div>
      </article>
    </>
  );
}

export default Terms;
