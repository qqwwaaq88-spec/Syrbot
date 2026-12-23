import { slash } from '../../utils/command.js';

export default {
  data: slash('ping'),
  defer: false,

  async execute({ interaction, t, reply }) {
    await reply('🏓 …');
    const sent = await interaction.fetchReply();
    const { ping } = interaction.client.ws; // -1 until the first heartbeat
    return interaction.editReply(t('ping.result', {
      ws: ping < 0 ? '—' : `${Math.round(ping)} ms`,
      rtt: sent.createdTimestamp - interaction.createdTimestamp,
    }));
  },
};
