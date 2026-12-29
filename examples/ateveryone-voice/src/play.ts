import { Readable } from 'node:stream';
import {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  StreamType,
} from '@discordjs/voice';
import { AttachmentOption, Command } from 'ateveryone';
import { InteractionContextType, MessageFlags } from 'discord-api-types/v10';

export class Play extends Command {
  name = 'play';
  description = 'Play a file in the voice channel you are in';
  override options = {
    file: new AttachmentOption({ description: 'An .ogg file, with Opus audio', required: true }),
  };
  override contexts = [InteractionContextType.Guild];

  async run(interaction: Command.Interaction<Play>, { file }: Command.Options<Play>) {
    const { guild, user } = interaction;
    const state = guild?.complete() ? guild.voiceStates.cache.get(user.id) : undefined;
    if (!state?.channel) {
      await interaction.reply({
        content: 'Join a voice channel first',
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    await interaction.deferReply();
    const connection = await state.channel.join();
    const { body } = await fetch(file.url);

    const player = createAudioPlayer();
    player.on('error', console.error);
    player.on(AudioPlayerStatus.Idle, () => connection.destroy());
    connection.subscribe(player);
    player.play(createAudioResource(Readable.from(body!), { inputType: StreamType.OggOpus }));

    await interaction.editReply(`Playing ${file.filename} in ${state.channel}`);
  }
}
