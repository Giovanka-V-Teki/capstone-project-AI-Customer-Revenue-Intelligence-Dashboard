import { cloneElement, isValidElement } from "react";
import { translateText } from "./translations";

const translatableProps = [
  "alt",
  "aria-label",
  "description",
  "hint",
  "label",
  "note",
  "placeholder",
  "title",
];

function localizeNode(node, language) {
  if (typeof node === "string") return translateText(node, language);
  if (Array.isArray(node)) {
    return node.map((child, index) => {
      const localizedChild = localizeNode(child, language);
      return isValidElement(localizedChild) && localizedChild.key == null
        ? cloneElement(localizedChild, { key: index })
        : localizedChild;
    });
  }
  if (!isValidElement(node)) return node;

  const props = {};
  const originalChildren = node.props.children;
  const localizedChildren = localizeNode(originalChildren, language);

  if (node.type === "option" && node.props.value == null) {
    const originalValue =
      typeof originalChildren === "string" ? originalChildren.trim() : null;
    if (
      originalValue &&
      localizedChildren !== originalChildren &&
      typeof localizedChildren === "string"
    ) {
      props.value = originalValue;
    }
  }

  for (const propName of translatableProps) {
    const value = node.props[propName];
    if (typeof value === "string") {
      props[propName] = translateText(value, language);
    }
  }

  if (originalChildren !== undefined) {
    props.children = localizedChildren;
  }

  return cloneElement(node, props);
}

export default function LocalizedContent({ language, children }) {
  return localizeNode(children, language);
}
