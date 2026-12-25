const NAMES: Record<string, string> = {
  playground: "Playground",
  web: "Website",
  api: "REST API",
  whatsapp: "WhatsApp",
  instagram: "Instagram",
};

export const channelName = (channel: string) => NAMES[channel] ?? channel;
