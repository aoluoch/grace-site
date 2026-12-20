import {
  documentToReactComponents,
  type Options,
} from "@contentful/rich-text-react-renderer";
import { BLOCKS, type Document, INLINES } from "@contentful/rich-text-types";
import { type ContentImage, imageUrl } from "../lib/content";
import { safeHref } from "../lib/text";

const heading = "font-serif leading-tight text-navy";

const options: Options = {
  renderNode: {
    [BLOCKS.PARAGRAPH]: (_, children) => <p className="whitespace-pre-line">{children}</p>,
    // Page titles are h1 and section titles h2, so content starts at h3.
    [BLOCKS.HEADING_1]: (_, children) => <h3 className={`${heading} text-2xl`}>{children}</h3>,
    [BLOCKS.HEADING_2]: (_, children) => <h3 className={`${heading} text-2xl`}>{children}</h3>,
    [BLOCKS.HEADING_3]: (_, children) => <h3 className={`${heading} text-xl`}>{children}</h3>,
    [BLOCKS.HEADING_4]: (_, children) => <h4 className={`${heading} text-lg`}>{children}</h4>,
    [BLOCKS.HEADING_5]: (_, children) => <h4 className={`${heading} text-lg`}>{children}</h4>,
    [BLOCKS.HEADING_6]: (_, children) => <h4 className={`${heading} text-lg`}>{children}</h4>,
    [BLOCKS.UL_LIST]: (_, children) => <ul className="list-disc space-y-1 pl-5">{children}</ul>,
    [BLOCKS.OL_LIST]: (_, children) => <ol className="list-decimal space-y-1 pl-5">{children}</ol>,
    [BLOCKS.QUOTE]: (_, children) => (
      <blockquote className="border-l-2 border-gold pl-4 text-navy italic">{children}</blockquote>
    ),
    [BLOCKS.HR]: () => <hr className="border-line" />,
    [BLOCKS.TABLE]: (_, children) => (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <tbody>{children}</tbody>
        </table>
      </div>
    ),
    [BLOCKS.TABLE_HEADER_CELL]: (_, children) => (
      <th className="border border-line bg-ivory px-3 py-2 text-navy">{children}</th>
    ),
    [BLOCKS.TABLE_CELL]: (_, children) => (
      <td className="border border-line px-3 py-2">{children}</td>
    ),
    // The content function replaces linked assets with a resolved image.
    [BLOCKS.EMBEDDED_ASSET]: (node) => {
      const image = node.data.target as ContentImage | null | undefined;
      if (!image?.url || !image.contentType.startsWith("image/")) return null;
      return <img src={imageUrl(image, 1000)} alt={image.alt} loading="lazy" className="rounded-lg" />;
    },
    [BLOCKS.EMBEDDED_ENTRY]: () => null,
    [INLINES.EMBEDDED_ENTRY]: () => null,
    [INLINES.ENTRY_HYPERLINK]: (_, children) => children,
    [INLINES.ASSET_HYPERLINK]: (_, children) => children,
    [INLINES.HYPERLINK]: (node, children) => {
      const href = safeHref(node.data.uri);
      if (!href) return children;
      return (
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-navy underline underline-offset-4 hover:text-wine"
        >
          {children}
        </a>
      );
    },
  },
};

export function RichText({ document }: { document?: Document }) {
  if (!document) return null;
  return (
    <div className="space-y-4 text-base leading-[26px] break-words text-muted [&_strong]:font-semibold [&_strong]:text-navy">
      {documentToReactComponents(document, options)}
    </div>
  );
}
