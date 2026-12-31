'use strict';

/**
 * A plain `View` whose look can switch it in and out of being its own layer
 * must say `collapsable={false}`.
 *
 * On Android, React Native draws a `View` with full opacity, no transform and
 * so on as part of its parent, and moves its children there. The moment one of
 * those values changes the children move again. When two such rows changed while
 * a child of theirs was being removed, a view was put into its new parent
 * before it had left the old one, and Android took the whole app down to a
 * white screen: every photo or PDF read that finished before its checklist did
 * (v1.19.0 to v1.21.1). `collapsable={false}` keeps the view, so nothing moves.
 *
 * What counts: `opacity`, `transform`, `zIndex`, `overflow` or `display` that
 * is not a constant, a conditional style from the file's own StyleSheet that
 * sets one of them, and a conditional `pointerEvents` or hiding prop.
 * Animated views and `Pressable` keep their own view already.
 */
const LAYER_STYLES = new Set(['opacity', 'transform', 'zIndex', 'overflow', 'display', 'pointerEvents', 'shadowColor']);
const LAYER_PROPS = new Set([
  'pointerEvents',
  'accessible',
  'importantForAccessibility',
  'accessibilityElementsHidden',
  'accessibilityViewIsModal',
  'aria-hidden',
]);
const CONSTANT_NAME = /^[A-Z][A-Z0-9_]*$/;

/** Objects that carry a render's own values. */
const CHANGING_OBJECT = /^(vm|props|state|panel|layout|item)$/;

/** Whether the value can differ between two renders, as far as the file shows. */
const canChange = (node) => {
  if (!node) return false;
  switch (node.type) {
    case 'ConditionalExpression':
    case 'LogicalExpression':
    case 'CallExpression':
      return true;
    case 'MemberExpression':
      return node.object.type === 'Identifier' && CHANGING_OBJECT.test(node.object.name);
    case 'TemplateLiteral':
      return node.expressions.some(canChange);
    case 'UnaryExpression':
      return node.operator === '!' || canChange(node.argument);
    case 'BinaryExpression':
      return /^[=!<>]/.test(node.operator) || canChange(node.left) || canChange(node.right);
    case 'Identifier':
      return !CONSTANT_NAME.test(node.name) && node.name !== 'undefined';
    case 'ArrayExpression':
      return node.elements.some(canChange);
    case 'ObjectExpression':
      return node.properties.some((property) => canChange(property.value));
    case 'TSAsExpression':
      return canChange(node.expression);
    default:
      return false;
  }
};

const keyOf = (property) => property.key?.name ?? property.key?.value;

module.exports = {
  meta: {
    type: 'problem',
    docs: { description: 'Require collapsable={false} on a View that can fold into its parent and out again' },
    schema: [],
    messages: {
      folds:
        '`{{what}}` can change while this View is on screen, which moves its children to another parent on Android and can blank the whole app. Add collapsable={false}.',
    },
  },
  create(context) {
    // A browser folds nothing.
    if ((context.filename ?? context.getFilename()).endsWith('.web.tsx')) return {};
    const layeredStyles = new Set();
    const views = [];

    /** The first thing in a `style` value that can change the View's layer. */
    const layerChange = (node, isConditional) => {
      if (!node) return null;
      switch (node.type) {
        case 'ArrayExpression':
          return node.elements.map((item) => layerChange(item, isConditional)).find(Boolean) ?? null;
        case 'ConditionalExpression':
          return layerChange(node.consequent, true) ?? layerChange(node.alternate, true);
        case 'LogicalExpression':
          return layerChange(node.right, true);
        case 'ObjectExpression': {
          const property = node.properties.find(
            (item) => LAYER_STYLES.has(keyOf(item)) && (isConditional || canChange(item.value)),
          );
          return property ? keyOf(property) : null;
        }
        case 'MemberExpression':
          return isConditional && node.object.name === 'styles' && layeredStyles.has(node.property.name)
            ? `styles.${node.property.name}`
            : null;
        default:
          return null;
      }
    };

    return {
      JSXOpeningElement(node) {
        if (node.name.name === 'View') views.push(node);
      },
      'CallExpression[callee.object.name="StyleSheet"][callee.property.name="create"]'(node) {
        for (const style of node.arguments[0]?.properties ?? []) {
          if (style.value?.properties?.some((item) => LAYER_STYLES.has(keyOf(item)))) layeredStyles.add(keyOf(style));
        }
      },
      'Program:exit'() {
        for (const view of views) {
          const attributes = view.attributes.filter((item) => item.type === 'JSXAttribute');
          const collapsable = attributes.find((item) => item.name.name === 'collapsable');
          if (collapsable?.value?.expression?.value === false) continue;
          for (const attribute of attributes) {
            const value = attribute.value?.expression;
            const what =
              attribute.name.name === 'style'
                ? layerChange(value, false)
                : LAYER_PROPS.has(attribute.name.name) && canChange(value)
                  ? attribute.name.name
                  : null;
            if (what === null) continue;
            context.report({ node: view, messageId: 'folds', data: { what } });
            break;
          }
        }
      },
    };
  },
};
