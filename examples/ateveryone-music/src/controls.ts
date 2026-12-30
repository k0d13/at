import { Button } from 'ateveryone';
import { ButtonStyle } from 'discord-api-types/v10';
import { InVoiceChat } from './in-voice-chat.ts';
import { queues } from './queue.ts';

// The buttons only change the queue, which then says so, and the widget is updated

export class Pause extends Button {
  id = 'pause';
  label = undefined;
  override emoji = { name: '⏸️' };
  override style = ButtonStyle.Secondary;
  override middlewares = [InVoiceChat];

  async run(interaction: Button.Interaction<Pause>) {
    await interaction.deferUpdate();
    queues.get(interaction.guild.id)?.togglePause();
  }
}

export class SkipSong extends Button {
  id = 'skip';
  label = undefined;
  override emoji = { name: '⏭️' };
  override style = ButtonStyle.Secondary;
  override middlewares = [InVoiceChat];

  async run(interaction: Button.Interaction<SkipSong>) {
    await interaction.deferUpdate();
    queues.get(interaction.guild.id)?.skip();
  }
}

export class Shuffle extends Button {
  id = 'shuffle';
  label = undefined;
  override emoji = { name: '🔀' };
  override style = ButtonStyle.Secondary;
  override middlewares = [InVoiceChat];

  async run(interaction: Button.Interaction<Shuffle>) {
    await interaction.deferUpdate();
    queues.get(interaction.guild.id)?.shuffle();
  }
}

export class Loop extends Button {
  id = 'loop';
  label = undefined;
  override emoji = { name: '🔁' };
  override style = ButtonStyle.Secondary;
  override middlewares = [InVoiceChat];

  async run(interaction: Button.Interaction<Loop>) {
    await interaction.deferUpdate();
    queues.get(interaction.guild.id)?.toggleLoop();
  }
}

export class StopMusic extends Button {
  id = 'stop';
  label = undefined;
  override emoji = { name: '⏹️' };
  override style = ButtonStyle.Secondary;
  override middlewares = [InVoiceChat];

  async run(interaction: Button.Interaction<StopMusic>) {
    await interaction.deferUpdate();
    queues.get(interaction.guild.id)?.stop();
  }
}
