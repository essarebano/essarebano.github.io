import { relative, resolve } from 'node:path';
import ts from 'typescript';

const root = resolve(import.meta.dirname, '../..');
const isStory = (file) => /\/workshop\/|\.stories\.tsx$/.test(file);

/**
 * Reads every React component of the site and the shared controls, and what the
 * stories pass to it, with the types that the build uses.
 */
export function readComponents() {
  const settings = resolve(root, 'apps/web/tsconfig.json');
  const { config } = ts.readConfigFile(settings, ts.sys.readFile);
  const web = ts.parseJsonConfigFileContent(
    config,
    ts.sys,
    resolve(root, 'apps/web'),
  );
  const ui = ts.sys.readDirectory(resolve(root, 'packages/ui/src'), ['.tsx']);
  const program = ts.createProgram([...web.fileNames, ...ui], web.options);
  const checker = program.getTypeChecker();
  const ours = program
    .getSourceFiles()
    .filter(
      ({ fileName }) =>
        fileName.startsWith(root) && !fileName.includes('/node_modules/'),
    );
  const isOurs = ({ declarations = [] }) =>
    declarations.some((node) => ours.includes(node.getSourceFile()));

  /** The component that a name stands for, also after an import */
  const found = new Map();
  const find = (name) => {
    let symbol = checker.getSymbolAtLocation(name);
    if (symbol && symbol.flags & ts.SymbolFlags.Alias)
      symbol = checker.getAliasedSymbol(symbol);
    return symbol && found.get(symbol.valueDeclaration);
  };
  const walk = (node, visit) => {
    visit(node);
    ts.forEachChild(node, (child) => walk(child, visit));
  };
  const tags = (node, use) =>
    walk(node, (tag) => {
      if (
        (ts.isJsxOpeningElement(tag) || ts.isJsxSelfClosingElement(tag)) &&
        ts.isIdentifier(tag.tagName)
      )
        use(tag, find(tag.tagName));
    });

  for (const file of ours) {
    if (!file.fileName.endsWith('.tsx')) continue;
    for (const statement of file.statements) {
      const declared = ts.isVariableStatement(statement)
        ? statement.declarationList.declarations
        : [statement];
      for (const node of declared) {
        if (
          ts.isTypeAliasDeclaration(node) ||
          ts.isInterfaceDeclaration(node) ||
          !node.name ||
          !ts.isIdentifier(node.name) ||
          !/^[A-Z]\w*[a-z]/.test(node.name.text)
        )
          continue;
        // It only loads the component of the same name.
        if (
          node.initializer &&
          ts.isCallExpression(node.initializer) &&
          node.initializer.expression.getText() === 'lazyWindow'
        )
          continue;
        const type = checker.getTypeAtLocation(node.name);
        const [call] = type.getCallSignatures();
        const isClass =
          ts.isClassDeclaration(node) &&
          node.heritageClauses?.some((clause) =>
            /\bComponent\b/.test(clause.getText()),
          );
        if (!call && !isClass) continue;
        const [input] = call?.parameters ?? [];
        const props = input
          ? checker
              .getTypeOfSymbolAtLocation(input, node)
              .getProperties()
              // A native element brings hundreds of its own.
              .filter(isOurs)
          : [];
        const exported = Boolean(
          ts.getCombinedModifierFlags(node) & ts.ModifierFlags.Export,
        );
        found.set(node, {
          name: node.name.text,
          file: relative(root, file.fileName),
          exported,
          sample: isStory(file.fileName),
          node,
          props: props.map((prop) => ({
            name: prop.name,
            text: ts.displayPartsToString(
              prop.getDocumentationComment(checker),
            ),
          })),
          inStories: false,
          /** The props that a story passes, unless it only turns them off */
          passed: new Set(),
          /** The components that it draws itself */
          draws: new Set(),
        });
      }
    }
  }
  for (const component of found.values())
    tags(component.node, (_, child) => {
      if (child) component.draws.add(child);
    });

  /** Props that a sample passes on, and count once a story sets them */
  const forwarded = [];
  /** The sample and the prop that a value comes from, if it is only passed on */
  const originOf = (value) => {
    if (!value || !ts.isIdentifier(value)) return;
    const node = checker.getSymbolAtLocation(value)?.valueDeclaration;
    if (!node || !ts.isBindingElement(node)) return;
    const input = node.parent.parent;
    const sample = ts.isParameter(input) && found.get(input.parent);
    return sample && { sample, prop: (node.propertyName ?? node.name).text };
  };
  /** Whether a value leaves the prop as if nobody had set it */
  const isOff = (value) =>
    value &&
    (value.kind === ts.SyntaxKind.FalseKeyword ||
      (ts.isIdentifier(value) && value.text === 'undefined'));
  for (const file of ours.filter(({ fileName }) => isStory(fileName))) {
    // What the stories of this page set, for a sample that takes it all.
    const set = new Set();
    walk(file, (node) => {
      if (
        ts.isPropertyAssignment(node) &&
        node.name.getText() === 'args' &&
        ts.isObjectLiteralExpression(node.initializer)
      )
        for (const arg of node.initializer.properties)
          if (arg.name && !isOff(arg.initializer))
            set.add(arg.name.text ?? arg.name.getText());
    });
    tags(file, (tag, component) => {
      if (!component) return;
      component.inStories = true;
      if (ts.isJsxOpeningElement(tag)) component.passed.add('children');
      for (const prop of tag.attributes.properties)
        if (ts.isJsxSpreadAttribute(prop)) {
          for (const name of set) component.passed.add(name);
        } else {
          const value =
            prop.initializer && ts.isJsxExpression(prop.initializer)
              ? prop.initializer.expression
              : prop.initializer;
          const name = prop.name.getText();
          const origin = originOf(value);
          if (origin) forwarded.push({ ...origin, component, name });
          else if (!isOff(value)) component.passed.add(name);
        }
    });
    // Storybook passes the args of a page to the component of that page.
    let subject;
    walk(file, (node) => {
      if (
        ts.isPropertyAssignment(node) &&
        node.name.getText() === 'component' &&
        ts.isIdentifier(node.initializer)
      )
        subject ??= find(node.initializer);
    });
    if (subject) {
      subject.inStories = true;
      for (const name of set) subject.passed.add(name);
    }
  }
  // A sample can pass a prop on to another sample.
  for (let before = -1, count = 0; count !== before;) {
    before = count;
    count = 0;
    for (const { sample, prop, component, name } of forwarded)
      if (sample.passed.has(prop)) {
        component.passed.add(name);
        count += 1;
      }
  }
  return [...found.values()].filter(({ sample }) => !sample);
}
