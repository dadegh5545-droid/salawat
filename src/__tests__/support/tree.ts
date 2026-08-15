/*
 * مشي في شجرة التصيير بحثاً عمّا يكسر الوصول.
 *
 * ليس ملف اختبار — مستثنى في إعداد jest بـ`/__tests__/support/`.
 *
 * لماذا الشجرة لا المتصفّح: react-native-web يصيّر
 * `accessibilityRole="button"` زرّاً حقيقياً، فما نراه هنا من أدوار
 * متداخلة أو بلا أسماء هو نفسه ما سيراه قارئ الشاشة. فحص المتصفّح يبقى
 * على البناء الفعلي، وهذه الاختبارات تمنع الانحدار قبل أن يصل إليه.
 *
 * نوعٌ بنيوي لا مستورد: `TestInstance` في هذا الإصدار لا يوفّر `findAll`،
 * وكل ما نحتاجه منه `props` و`children`.
 */

export interface TreeNode {
  props?: Record<string, unknown>;
  children?: unknown[];
}

/** أدوار تصير عناصر تفاعلية في المتصفّح، فلكلٍّ اسم منطوق لازم */
export const INTERACTIVE_ROLES = ['button', 'tab', 'radio', 'switch', 'link', 'checkbox'];

export interface UnnamedNode {
  role: string;
  label: string | undefined;
}

const isNode = (value: unknown): value is TreeNode =>
  typeof value === 'object' && value !== null;

const roleOf = (node: TreeNode): string | undefined => {
  const role = node.props?.accessibilityRole ?? node.props?.role;
  return typeof role === 'string' ? role : undefined;
};

/** كل عناصر الشجرة بدءاً من الجذر */
export function allNodes(root: TreeNode): TreeNode[] {
  const out: TreeNode[] = [];

  const visit = (node: unknown) => {
    if (!isNode(node)) return;
    out.push(node);
    for (const child of node.children ?? []) visit(child);
  };

  visit(root);
  return out;
}

/** كل النصوص داخل عنصر — البديل عن التسمية الصريحة */
export function textOf(root: TreeNode): string {
  const out: string[] = [];

  const visit = (node: unknown) => {
    if (typeof node === 'string') {
      out.push(node);
      return;
    }
    if (!isNode(node)) return;
    for (const child of node.children ?? []) visit(child);
  };

  visit(root);
  return out.join(' ').trim();
}

/** كل عنصر يحمل دوراً تفاعلياً */
export function interactiveNodes(root: TreeNode): TreeNode[] {
  return allNodes(root).filter((node) => {
    const role = roleOf(node);
    return role !== undefined && INTERACTIVE_ROLES.includes(role);
  });
}

/**
 * دورٌ تفاعلي داخل دورٍ تفاعلي.
 *
 * زرٌّ داخل زرّ ترميز غير صالح: المتصفّح يعيد ترتيبه كما يشاء، ولا يعرف
 * المستخدم أيّهما فعّل، ويتخبّط فيه التنقّل بلوحة المفاتيح.
 */
export function nestedInteractive(root: TreeNode): string[] {
  const found: string[] = [];

  for (const outer of interactiveNodes(root)) {
    for (const inner of interactiveNodes(outer)) {
      if (inner === outer) continue;
      found.push(`${roleOf(inner)} داخل ${roleOf(outer)}`);
    }
  }

  return found;
}

/** كل عنصر تفاعلي بلا تسمية منطوقة ولا نصّ ظاهر */
export function unnamedInteractive(root: TreeNode): UnnamedNode[] {
  return interactiveNodes(root)
    .map((node) => ({
      role: roleOf(node) as string,
      label: node.props?.accessibilityLabel as string | undefined,
      text: textOf(node),
    }))
    .filter((entry) => !entry.label && !entry.text)
    .map(({ role, label }) => ({ role, label }));
}

/** عدد العناصر الحاملة لدور بعينه */
export function countRole(root: TreeNode, role: string): number {
  return allNodes(root).filter((node) => roleOf(node) === role).length;
}

/** أوّل عنصر يحمل الدور المطلوب */
export function findRole(root: TreeNode, role: string): TreeNode | undefined {
  return allNodes(root).find((node) => roleOf(node) === role);
}

/**
 * أوّل عنصر بتسمية بعينها.
 *
 * البديل عن `getByLabelText` حين يكون العنصر خارج نافذة `aria-modal`:
 * استعلامات مكتبة الاختبار تُخفي حينها كل ما خارج النافذة — وهو السلوك
 * الصحيح لقارئ الشاشة — بينما نحن نتحقّق من البنية نفسها.
 */
export function findLabel(root: TreeNode, label: string): TreeNode | undefined {
  return allNodes(root).find((node) => node.props?.accessibilityLabel === label);
}
