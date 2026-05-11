import { httpGet } from './http';

export type DictionaryTreeNode = {
  id: number;
  name: string;
  type: string;
  children: DictionaryTreeNode[];
};

export async function getRegionDictionary(): Promise<Response> {
  return httpGet('/dictionary/regions');
}

export async function getStateDictionary(): Promise<Response> {
  return httpGet('/dictionary/states');
}

export async function getSeriesDictionary(): Promise<Response> {
  return httpGet('/dictionary/series');
}
