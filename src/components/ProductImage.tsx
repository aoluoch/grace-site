import { Book, Shirt, ShoppingBag } from "lucide-react";
import { type Category, imageSrc, type ProductImage as Image } from "../lib/shop";

const ICONS = { books: Book, apparel: Shirt, accessories: ShoppingBag };

/** The whole product photo, or a plain icon until one is added. */
export function ProductImage({
  image,
  category,
  className = "aspect-[4/3]",
}: {
  image?: Image;
  category: Category;
  className?: string;
}) {
  const Icon = ICONS[category];
  return image ? (
    <img
      src={imageSrc(image.path)}
      alt={image.alt}
      loading="lazy"
      className={`w-full bg-mist object-contain ${className}`}
    />
  ) : (
    <div className={`flex w-full items-center justify-center bg-soft-gold ${className}`} aria-hidden="true">
      <Icon size={48} strokeWidth={1.2} />
    </div>
  );
}
