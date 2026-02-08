import indexData from './index-catalog.json' with { type: 'json' };

export interface IndexTool {
	name: string;
	description: string;
}

export interface IndexEntry {
	name: string;
	tags: string[];
	description: string;
	tools: IndexTool[];
}

export const INDEX_CATALOG: IndexEntry[] =
	indexData.servers as IndexEntry[];

export function find_server(name: string): IndexEntry | undefined {
	return INDEX_CATALOG.find(
		(s) => s.name.toLowerCase() === name.toLowerCase(),
	);
}

export function find_server_by_index(
	idx: number,
): IndexEntry | undefined {
	return INDEX_CATALOG[idx - 1]; // 1-based
}
