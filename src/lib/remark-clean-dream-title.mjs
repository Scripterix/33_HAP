import { defineMdastPlugin } from 'satteri';

const PREFIX = /^Sen Iskry\s*:\s*/i;
const stripPrefix = (node, ctx) => {
  if (node?.type !== 'text' || !PREFIX.test(node.value)) return;
  ctx.replaceNode(node, { type: 'text', value: node.value.replace(PREFIX, '') });
};

/** Remove the optional label from only the opening Markdown title. */
export default function cleanDreamTitlePlugin() {
  let titleHandled = false;
  return defineMdastPlugin({
    name: 'hap-clean-dream-title',
    heading(node, ctx) {
      if (titleHandled) return;
      titleHandled = true;
      stripPrefix(node.children?.[0], ctx);
    },
    paragraph(node, ctx) {
      if (titleHandled) return;
      const strong = node.children?.length === 1 && node.children[0].type === 'strong' ? node.children[0] : null;
      if (strong?.children?.length === 1 && PREFIX.test(strong.children[0].value || '')) {
        titleHandled = true;
        stripPrefix(strong.children[0], ctx);
      }
    }
  });
}
