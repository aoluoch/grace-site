import { Book, Heart, ShoppingBag } from "lucide-react";
import { Card, CardGrid } from "../components/ui/Card";
import { PageHeader } from "../components/ui/PageHeader";
import { Section } from "../components/ui/Section";
import { usePageMeta } from "../hooks/usePageMeta";
import { CONTACT } from "../lib/siteContent";

export default function Shop() {
  usePageMeta("GAM Shop", "Books, apparel and accessories from Grace Arena. Opening soon.");
  return (
    <>
      <PageHeader
        eyebrow="The GAM Shop / Opening soon"
        title="Take the message with you."
        intro={`Our new shop is on its way. To ask about an item now, call ${CONTACT.phone}.`}
      />
      <Section>
        <CardGrid>
          <Card icon={Book} title="Books">
            Teaching and devotional resources.
          </Card>
          <Card icon={ShoppingBag} title="Apparel">
            Clothing from Grace Arena.
          </Card>
          <Card icon={Heart} title="Accessories">
            Items for everyday use.
          </Card>
        </CardGrid>
      </Section>
    </>
  );
}
