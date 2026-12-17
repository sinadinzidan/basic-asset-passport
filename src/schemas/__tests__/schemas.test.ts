import { describe, expect, it } from 'vitest';

import { NOTE_BODY_MAX_LENGTH, NOTE_TITLE_MAX_LENGTH } from '../../constants/notes';
import { AssetsView } from '../../enums/assetsView';
import { AssetTab } from '../../enums/assetTab';
import {
  AgentListResponseSchema,
  AgentMessageSchema,
  AgentReplyResponseSchema,
  AgentSchema,
} from '../agent';
import {
  AssetChildCountGroupSchema,
  AssetIdentifierSchema,
  AssetListPropertiesSchema,
  AssetPlantGroupSchema,
} from '../asset';
import { DocumentPropertiesSchema, UploadLinkResponseSchema } from '../document';
import { RetryAfterErrorSchema } from '../httpError';
import { NavigationStateSchema } from '../navigation';
import { NewAssetNoteSchema, NotePropertiesSchema } from '../note';
import { OptionalTextSchema } from '../text';
import {
  AverageDatapointSchema,
  DatapointsItemSchema,
  DatapointsResponseSchema,
} from '../timeseries';

describe('OptionalTextSchema', () => {
  it('keeps text as it is', () => {
    expect(OptionalTextSchema.parse(' Pump ')).toBe(' Pump ');
  });

  it.each([[undefined], [null], [''], ['   ']])('reads %j as no text', (value) => {
    expect(OptionalTextSchema.parse(value)).toBeNull();
  });

  it('rejects a value that is not text', () => {
    expect(OptionalTextSchema.safeParse(42).success).toBe(false);
  });
});

describe('AssetListPropertiesSchema', () => {
  it('reads the list properties and fills the missing ones with null', () => {
    expect(AssetListPropertiesSchema.parse({ name: 'Pump', flocStatus: 'Operating' })).toEqual({
      name: 'Pump',
      description: null,
      plantName: null,
      flocStatus: 'Operating',
      abcIndicatorName: null,
    });
  });

  it('drops properties the list does not show', () => {
    expect(AssetListPropertiesSchema.parse({ name: 'Pump', uid: 'x' })).not.toHaveProperty('uid');
  });

  it('rejects a property of the wrong type', () => {
    expect(AssetListPropertiesSchema.safeParse({ name: 42 }).success).toBe(false);
  });
});

describe('AssetIdentifierSchema', () => {
  it('keeps only the space and external ID', () => {
    expect(AssetIdentifierSchema.parse({ space: 's', externalId: 'x', name: 'Pump' })).toEqual({
      space: 's',
      externalId: 'x',
    });
  });

  it('rejects an identifier without an external ID', () => {
    expect(AssetIdentifierSchema.safeParse({ space: 's' }).success).toBe(false);
  });
});

describe('AssetChildCountGroupSchema', () => {
  it('reads the parent and the count of its children', () => {
    const group = AssetChildCountGroupSchema.parse({
      group: { parent: { space: 's', externalId: 'x' } },
      aggregates: [{ aggregate: 'count', property: 'externalId', value: 3 }],
    });

    expect(group.group.parent).toEqual({ space: 's', externalId: 'x' });
    expect(group.aggregates[0].value).toBe(3);
  });

  it('rejects a group without a parent or a count', () => {
    expect(AssetChildCountGroupSchema.safeParse({ group: {}, aggregates: [] }).success).toBe(false);
  });
});

describe('AssetPlantGroupSchema', () => {
  it('reads the plant name', () => {
    expect(AssetPlantGroupSchema.parse({ group: { plantName: 'Ruwais' } })).toEqual({
      group: { plantName: 'Ruwais' },
    });
  });

  it.each([[''], ['   '], [7]])('rejects the plant name %j', (plantName) => {
    expect(AssetPlantGroupSchema.safeParse({ group: { plantName } }).success).toBe(false);
  });
});

describe('NotePropertiesSchema', () => {
  it('reads the title, text, author and created-at time, with null for what is missing or blank', () => {
    expect(NotePropertiesSchema.parse({ title: 'Seal', body: '  ' })).toEqual({
      title: 'Seal',
      body: null,
      author: null,
      createdAt: null,
    });
    expect(
      NotePropertiesSchema.parse({ title: 'Seal', createdAt: '2026-11-13T08:00:00.000Z' })
        .createdAt,
    ).toBe('2026-11-13T08:00:00.000Z');
  });
});

describe('NewAssetNoteSchema', () => {
  it('trims the title and the text', () => {
    expect(NewAssetNoteSchema.parse({ title: ' Seal ', body: ' Fine ' })).toEqual({
      title: 'Seal',
      body: 'Fine',
    });
  });

  it('accepts a note without text', () => {
    expect(NewAssetNoteSchema.parse({ title: 'Seal', body: '   ' })).toEqual({
      title: 'Seal',
      body: '',
    });
  });

  it('rejects a blank title', () => {
    expect(NewAssetNoteSchema.safeParse({ title: '   ', body: 'Fine' }).success).toBe(false);
  });

  it('rejects a title or a text that is too long', () => {
    const longTitle = 'a'.repeat(NOTE_TITLE_MAX_LENGTH + 1);
    const longBody = 'a'.repeat(NOTE_BODY_MAX_LENGTH + 1);

    expect(NewAssetNoteSchema.safeParse({ title: longTitle, body: '' }).success).toBe(false);
    expect(NewAssetNoteSchema.safeParse({ title: 'Seal', body: longBody }).success).toBe(false);
  });

  it('accepts a title and a text of exactly the longest length', () => {
    const title = 'a'.repeat(NOTE_TITLE_MAX_LENGTH);
    const body = 'a'.repeat(NOTE_BODY_MAX_LENGTH);

    expect(NewAssetNoteSchema.safeParse({ title, body }).success).toBe(true);
  });
});

describe('DocumentPropertiesSchema', () => {
  it('reads the file properties and turns the upload time into milliseconds', () => {
    expect(
      DocumentPropertiesSchema.parse({
        name: 'Manual.pdf',
        mimeType: 'application/pdf',
        isUploaded: true,
        uploadedTime: '2026-11-05T12:00:00.000Z',
      }),
    ).toEqual({
      name: 'Manual.pdf',
      mimeType: 'application/pdf',
      isUploaded: true,
      uploadedTime: Date.UTC(2026, 10, 5, 12),
    });
  });

  it('reads a file that is not uploaded yet', () => {
    expect(DocumentPropertiesSchema.parse({})).toEqual({
      name: null,
      mimeType: null,
      isUploaded: false,
      uploadedTime: null,
    });
  });

  it('has no upload time when the time cannot be read', () => {
    expect(DocumentPropertiesSchema.parse({ uploadedTime: 'soon' }).uploadedTime).toBeNull();
  });
});

describe('UploadLinkResponseSchema', () => {
  it('reads the upload link of the first item', () => {
    const parsed = UploadLinkResponseSchema.parse({
      items: [{ uploadUrl: 'https://upload.test/1' }, { uploadUrl: 'https://upload.test/2' }],
    });

    expect(parsed.items[0].uploadUrl).toBe('https://upload.test/1');
  });

  it.each([[{}], [{ items: [] }], [{ items: [{ uploadUrl: '' }] }], [{ items: ['x'] }]])(
    'rejects %j, which holds no link',
    (data) => {
      expect(UploadLinkResponseSchema.safeParse(data).success).toBe(false);
    },
  );
});

describe('datapoints schemas', () => {
  it('reads the items of a datapoints answer', () => {
    expect(DatapointsResponseSchema.parse({ items: ['a'] }).items).toEqual(['a']);
    expect(DatapointsResponseSchema.safeParse({}).success).toBe(false);
  });

  it('reads the series of an item, with no readings when it lists none', () => {
    expect(DatapointsItemSchema.parse({ instanceId: { space: 'ts', externalId: 'PI.1' } })).toEqual(
      {
        instanceId: { space: 'ts', externalId: 'PI.1' },
        datapoints: [],
      },
    );
    expect(DatapointsItemSchema.safeParse({ instanceId: 'nope' }).success).toBe(false);
  });

  it('reads a reading only when it has a time and an average', () => {
    expect(AverageDatapointSchema.safeParse({ timestamp: 1, average: 2 }).success).toBe(true);
    expect(AverageDatapointSchema.safeParse({ timestamp: 1 }).success).toBe(false);
  });
});

describe('agent schemas', () => {
  it('reads the items of an agent lookup', () => {
    expect(AgentListResponseSchema.safeParse({ items: [] }).success).toBe(true);
    expect(AgentListResponseSchema.safeParse({ agents: [] }).success).toBe(false);
  });

  it('reads an agent that has an external ID, with or without a name', () => {
    expect(AgentSchema.safeParse({ externalId: 'a' }).success).toBe(true);
    expect(AgentSchema.safeParse({ externalId: '' }).success).toBe(false);
    expect(AgentSchema.safeParse({ name: 'No ID' }).success).toBe(false);
  });

  it('reads a reply that lists messages, with or without a cursor', () => {
    expect(AgentReplyResponseSchema.safeParse({ response: { messages: [] } }).success).toBe(true);
    expect(AgentReplyResponseSchema.safeParse({ response: {} }).success).toBe(false);
    expect(AgentReplyResponseSchema.safeParse({}).success).toBe(false);
  });

  it('reads a message, leaving out a content or actions it does not understand', () => {
    expect(AgentMessageSchema.parse({ role: 'agent', content: 'text', actions: 'x' })).toEqual({
      role: 'agent',
      content: undefined,
      actions: undefined,
    });
    expect(AgentMessageSchema.parse({ content: { text: 'Hi' }, actions: [1] })).toEqual({
      content: { text: 'Hi' },
      actions: [1],
    });
  });
});

describe('NavigationStateSchema', () => {
  it('reads a full state as it was stored', () => {
    const state = {
      selectedAsset: { space: 's', externalId: 'x' },
      activeAssetTab: AssetTab.NOTES,
      searchQuery: 'pump',
      assetTableCursors: ['c2'],
      timeseriesChart: { sig: 'ts:PI.1' },
      isAssistantOpen: true,
      assetsView: AssetsView.LIST,
      twinScene: 'scene:a',
      twinRevisionId: 4,
      twinNodeId: 9,
      twinExpandedAssets: ['s:FLOC-1'],
      isTwinGhost: true,
      isTwinThreeDOnly: true,
      threeDAsset: { space: 's', externalId: 'y' },
    };

    expect(NavigationStateSchema.parse(state)).toEqual(state);
  });

  it('falls back field by field on what it cannot read', () => {
    expect(
      NavigationStateSchema.parse({
        selectedAsset: 'x',
        activeAssetTab: 'NOPE',
        searchQuery: 7,
        assetTableCursors: ['c2', ''],
        timeseriesChart: {},
        isAssistantOpen: 'yes',
        assetsView: 'NOPE',
        twinScene: 7,
        twinRevisionId: 'x',
        twinNodeId: -3,
        twinExpandedAssets: ['s:FLOC-1', ''],
        isTwinGhost: 'yes',
        isTwinThreeDOnly: 'yes',
        threeDAsset: 'x',
      }),
    ).toEqual({
      selectedAsset: null,
      activeAssetTab: AssetTab.PROPERTIES,
      searchQuery: '',
      assetTableCursors: [],
      twinScene: '',
      twinExpandedAssets: [],
    });
  });

  it('rejects a state that is not an object', () => {
    expect(NavigationStateSchema.safeParse('x').success).toBe(false);
  });
});

describe('RetryAfterErrorSchema', () => {
  it('reads the headers of an HTTP error', () => {
    const parsed = RetryAfterErrorSchema.safeParse({
      status: 429,
      headers: { 'retry-after': '3' },
    });

    expect(parsed.success && parsed.data.headers['retry-after']).toBe('3');
  });

  it('rejects an error that carries no headers', () => {
    expect(RetryAfterErrorSchema.safeParse(new Error('offline')).success).toBe(false);
    expect(RetryAfterErrorSchema.safeParse({ headers: 'x' }).success).toBe(false);
  });
});
