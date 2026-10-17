import { Client, isFullPage } from "@notionhq/client";
import type { PageObjectResponse } from "@notionhq/client/build/src/api-endpoints";

export async function resolveDataSourceId(
    notion: Client,
    databaseOrSourceId: string
): Promise<string> {
    try {
        await notion.dataSources.retrieve({ data_source_id: databaseOrSourceId });
        return databaseOrSourceId;
    } catch {
        // Not a data source id — try as database id
    }

    const db = await notion.databases.retrieve({
        database_id: databaseOrSourceId,
    });

    if ("data_sources" in db && db.data_sources.length > 0) {
        return db.data_sources[0].id;
    }

    throw new Error(
        "Could not resolve a Notion data source. Share the database with your integration and use the database URL ID."
    );
}

export async function queryAllPages(
    notion: Client,
    dataSourceId: string
): Promise<PageObjectResponse[]> {
    const pages: PageObjectResponse[] = [];
    let cursor: string | undefined;

    do {
        const response = await notion.dataSources.query({
            data_source_id: dataSourceId,
            start_cursor: cursor,
            page_size: 100,
        });

        for (const row of response.results) {
            if (isFullPage(row)) pages.push(row);
        }

        cursor = response.has_more ? response.next_cursor ?? undefined : undefined;
    } while (cursor);

    return pages;
}
