import { useMemo } from 'react';
import { Badge, Box, createTreeCollection, Link as ChakraLink, Stack, Table, Text, TreeView } from '@chakra-ui/react';
import { Archive, Braces, ChevronRight, Download, File, Folder, Image, MoreHorizontal } from 'pixelarticons/react';
import { useTranslation } from 'react-i18next';
import { sampleFor, type ImportTask } from '@/modules/datasets/constants';
import { sampleLayout, type LayoutNode } from '@/modules/datasets/sample-layout';
import type { Schemas } from '@/shared/api/client';

type TaskType = Schemas['TaskType'];

const ICON = { archive: Archive, folder: Folder, image: Image, json: Braces, file: File, more: MoreHorizontal } as const;
const NO_SELECTION: string[] = [];

function NodeLabel({ node }: { node: LayoutNode }) {
  const { t } = useTranslation();
  const Icon = ICON[node.kind];
  const more = node.kind === 'more';
  return (
    <>
      <Icon width={16} height={16} />
      <Text as="span" flex="1" truncate fontFamily={more ? undefined : 'mono'} color={more ? 'fg.muted' : undefined}>
        {more ? t('datasets.newImport.sample.moreFiles', { count: node.count }) : node.name}
      </Text>
      {node.note && (
        <Badge variant="subtle" colorPalette="brand" size="sm" flexShrink="0">
          {t(`datasets.newImport.sample.note.${node.note}`)}
        </Badge>
      )}
    </>
  );
}

/** A sample zip's folders and files, for reading: branches open and close, nothing is selected. */
function SampleTree({ tree, expanded, label }: { tree: LayoutNode; expanded: string[]; label: string }) {
  const collection = useMemo(
    () =>
      createTreeCollection<LayoutNode>({
        nodeToValue: (node) => node.id,
        nodeToString: (node) => node.name,
        rootNode: { id: 'ROOT', name: '', kind: 'folder', children: [tree] },
      }),
    [tree],
  );
  return (
    <TreeView.Root
      collection={collection}
      defaultExpandedValue={expanded}
      selectedValue={NO_SELECTION}
      size="sm"
      data-testid="import-sample-tree"
    >
      <TreeView.Label srOnly>{label}</TreeView.Label>
      <TreeView.Tree>
        <TreeView.Node<LayoutNode>
          indentGuide={<TreeView.BranchIndentGuide />}
          render={({ node, nodeState }) =>
            nodeState.isBranch ? (
              <TreeView.BranchControl data-kind={node.kind}>
                <TreeView.BranchIndicator>
                  <ChevronRight width={16} height={16} />
                </TreeView.BranchIndicator>
                <NodeLabel node={node} />
              </TreeView.BranchControl>
            ) : (
              <TreeView.Item data-kind={node.kind}>
                <NodeLabel node={node} />
              </TreeView.Item>
            )
          }
        />
      </TreeView.Tree>
    </TreeView.Root>
  );
}

/** A sample CSV's header and first rows, with the target column marked. */
function SampleTable({ columns, rows, target }: { columns: string[]; rows: string[][]; target: string }) {
  const { t } = useTranslation();
  const isTarget = (name: string) => name === target;
  return (
    <Table.ScrollArea borderRadius="l3" borderWidth="1px" borderColor="border" bg="surface-raised">
      <Table.Root size="sm" data-testid="import-sample-table">
        <Table.Header>
          <Table.Row>
            {columns.map((name) => (
              <Table.ColumnHeader
                key={name}
                fontFamily="mono"
                whiteSpace="nowrap"
                bg={isTarget(name) ? 'brand.subtle' : undefined}
                data-target={isTarget(name) ? name : undefined}
              >
                {name}
                {isTarget(name) && (
                  <Badge variant="solid" colorPalette="brand" size="sm" ms="2">
                    {t('datasets.newImport.sample.target')}
                  </Badge>
                )}
              </Table.ColumnHeader>
            ))}
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {[...rows, columns.map(() => '...')].map((row) => (
            <Table.Row key={row.join(',')}>
              {row.map((cell, j) => (
                <Table.Cell key={columns[j]} fontFamily="mono" color="fg.muted" bg={isTarget(columns[j]) ? 'brand.subtle' : undefined}>
                  {cell}
                </Table.Cell>
              ))}
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}

/** What a file for the task looks like, shown from the sample (a tree for a zip, the first rows for a CSV), and the sample to download. */
export function SampleLayout({ task }: { task: TaskType }) {
  const { t } = useTranslation();
  const sample = sampleFor(task);
  // Build once per task so the tree keeps its open folders across renders.
  const layout = useMemo(() => (sample ? sampleLayout(task as ImportTask) : null), [sample, task]);
  if (!sample) return null;
  const title = t('datasets.newImport.sample.title');
  return (
    <Stack gap="2" mt="2" data-testid="import-sample-hint">
      <Box>
        <Text textStyle="body-sm" fontWeight="semibold">
          {title}
        </Text>
        <Text textStyle="body-sm" color="fg.muted">
          {t(`datasets.newImport.sample.format.${task}`, { target: sample.target })}
        </Text>
      </Box>
      {layout?.kind === 'tree' && (
        <Box borderRadius="l3" borderWidth="1px" borderColor="border" bg="surface-raised" p="1">
          <SampleTree tree={layout.tree} expanded={layout.expanded} label={title} />
        </Box>
      )}
      {layout?.kind === 'table' && <SampleTable columns={layout.columns} rows={layout.rows} target={layout.target} />}
      <ChakraLink
        href={sample.href}
        download
        alignSelf="start"
        textStyle="body-sm"
        color="brand-text"
        fontWeight="medium"
        data-testid="import-sample"
      >
        <Download width={16} height={16} />
        {t('datasets.newImport.sample.link')}
      </ChakraLink>
    </Stack>
  );
}
