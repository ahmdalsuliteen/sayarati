// Microsoft 365 / Entra ID settings. These are public identifiers, not secrets.
// Access is enforced by SharePoint permissions (security groups), not by this file.
export const msConfig = {
  clientId: '4c7b98d2-1760-431f-8b15-accdeb612cfd',
  tenantId: '34704b5e-968b-482e-ba3d-c2d389eecd4d',
  host: 'hakagroup.sharepoint.com',
  sitePath: '/sites/HAKALegal',
  groups: {
    board:   '47719ef4-6bfe-4312-a268-ba21adfd7540', // HAKA-Board          -> read only
    leaders: 'aac58aea-41ce-4307-9044-5b09077510ba', // HAKA-Legal-Leaders  -> Head of Legal
    team:    '68df1475-cf4c-4ef1-8fec-c69639fca282', // HAKA-Legal-Team     -> Legal staff
    it:      'a38d908b-7cef-4648-9cc9-fda75c66e257', // HAKA-IT             -> full control
    chair:   'fcc80ecf-9077-47db-b726-7c9df5384ee1',      // HAKA-Chairman       -> Chairman (read only, board dashboard)
    vice:    'f3babf02-a9ab-476b-9e42-f56ad33d8f4e'   // HAKA-ViceChairman   -> Vice Chairman (read only, board dashboard)
  }
};

// Legal AI agent (Microsoft 365 Copilot). Opens in a new tab; access is enforced by Microsoft 365.
export const agentUrl = 'https://m365.cloud.microsoft/chat/agent/T_7d88d8a4-7f79-d15d-d7ef-970286e38eb2.62967015-fd33-429a-94eb-e8c5a3f954a9.gpt.ff3502d4-6c8b-4a56-a6da-a063dc2d14e3';
