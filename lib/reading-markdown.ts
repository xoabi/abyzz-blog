import type { Parent, Root, Text } from "mdast";
import path from "node:path";
import sharp from "sharp";

function safeUrl(value: string) {
  return (
    !value.startsWith("//") &&
    !/[\s\\]/.test(value) &&
    (!/^[a-z][a-z\d+.-]*:/i.test(value) || /^https?:\/\//i.test(value))
  );
}

export function safeReadingMarkdown() {
  return async (tree: Root) => {
    async function walk(parent: Parent): Promise<void> {
      for (let index = parent.children.length - 1; index >= 0; index--) {
        const node = parent.children[index];
        if (!node) continue;
        if (node.type === "html") {
          if (
            /^<\/?(?:script|iframe|style|object|embed)\b/i.test(
              node.value.trim()
            )
          ) {
            parent.children.splice(index, 1);
          } else {
            const literal: Text = { type: "text", value: node.value };
            if (parent.type === "paragraph" || parent.type === "heading")
              parent.children.splice(index, 1, literal);
            else
              parent.children.splice(index, 1, {
                type: "paragraph",
                children: [literal],
              });
          }
          continue;
        }
        if (node.type === "image") {
          const allowed =
            /^\/(?:entries|_drafts)\/[a-z0-9-]+\/[a-f\d]{16}\.(?:png|webp)$/.test(
              node.url
            ) ||
            (/^\/experiments\/vault-[a-z0-9-]+\/[A-Za-z0-9._()%~-]+\.(?:png|jpe?g|gif|webp)$/i.test(
              node.url
            ) &&
              !/(?:\.{2}|%(?:2e|2f|5c))/i.test(node.url));
          if (!allowed) {
            parent.children.splice(index, 1, {
              type: "text",
              value: node.alt ?? "",
            });
            continue;
          }
          const size = /^obsidian-image:(\d{1,4})x(\d{1,5})$/.exec(
            node.title ?? ""
          );
          let dimensions = size
            ? { width: Number(size[1]), height: Number(size[2]) }
            : undefined;
          if (!dimensions && node.url.startsWith("/experiments/vault-")) {
            try {
              const imagePath = path.join(
                process.cwd(),
                "public",
                decodeURIComponent(node.url.slice(1))
              );
              const metadata = await sharp(imagePath).metadata();
              if (metadata.width && metadata.height) {
                dimensions = { width: metadata.width, height: metadata.height };
              }
            } catch {
              // Missing source images keep their existing alt-text rendering.
            }
          }
          node.title = null;
          node.data = {
            hProperties: {
              loading: "lazy",
              ...dimensions,
            },
          };
        }
        if (node.type === "link" && !safeUrl(node.url)) {
          await walk(node);
          parent.children.splice(index, 1, ...node.children);
          continue;
        }
        if (node.type === "definition" && !safeUrl(node.url)) {
          parent.children.splice(index, 1);
          continue;
        }
        if (node.type === "imageReference") {
          parent.children.splice(index, 1, {
            type: "text",
            value: node.alt ?? "",
          });
          continue;
        }
        if (node.type === "text" && node.value.includes("==")) {
          const pieces = node.value.split(/(==[^=\n]+==)/);
          parent.children.splice(
            index,
            1,
            ...pieces.filter(Boolean).map(
              (
                piece
              ):
                | Text
                | {
                    type: "emphasis";
                    data: { hName: string };
                    children: Text[];
                  } =>
                /^==[^=\n]+==$/.test(piece)
                  ? {
                      type: "emphasis",
                      data: { hName: "mark" },
                      children: [{ type: "text", value: piece.slice(2, -2) }],
                    }
                  : { type: "text", value: piece }
            )
          );
          continue;
        }
        if (node.type === "blockquote") {
          const paragraph = node.children[0];
          const lead =
            paragraph?.type === "paragraph" ? paragraph.children[0] : undefined;
          const match =
            lead?.type === "text"
              ? /^\[!([\w-]+)\]([+-])? *(.*)(?:\n|$)/.exec(lead.value)
              : null;
          if (
            match &&
            paragraph?.type === "paragraph" &&
            lead?.type === "text"
          ) {
            const title = match[3]?.trim() || match[1] || "Note";
            lead.value = lead.value.slice(match[0].length);
            const heading = {
              type: "strong" as const,
              children: [
                {
                  type: "text" as const,
                  value: title.charAt(0).toUpperCase() + title.slice(1),
                },
              ],
            };
            if (match[2]) {
              node.children.unshift({
                type: "paragraph",
                children: [heading],
                data: { hName: "summary" },
              });
            } else {
              paragraph.children.unshift(heading, { type: "break" });
            }
            node.data = {
              ...(match[2] ? { hName: "details" } : {}),
              hProperties: {
                className: ["obsidian-callout", "scoop"],
                ...(match[2] === "+" ? { open: true } : {}),
              },
            };
          }
        }
        if ("children" in node) await walk(node);
      }
    }
    await walk(tree);
    function hardBreaks(parent: Parent, inParagraph = false) {
      const inside = inParagraph || parent.type === "paragraph";
      for (let index = parent.children.length - 1; index >= 0; index--) {
        const child = parent.children[index];
        if (!child) continue;
        if (inside && child.type === "text" && child.value.includes("\n")) {
          const lines = child.value.split("\n");
          const replacement = lines.flatMap((value, line) =>
            line
              ? [{ type: "break" as const }, { type: "text" as const, value }]
              : [{ type: "text" as const, value }]
          );
          parent.children.splice(index, 1, ...replacement);
        } else if ("children" in child) {
          hardBreaks(child, inside);
        }
      }
    }
    hardBreaks(tree);
  };
}
