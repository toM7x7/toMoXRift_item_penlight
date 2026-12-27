// 先頭が初期色。短押しで左から順に進む。表記は #RRGGBB。
export const palettes = {
  live: {
    label: 'ライブ',
    colors: [
      '#ff419b', '#ff3039', '#ff8a19', '#ffdf22', '#42ec70',
      '#22e8ff', '#3970ff', '#b765ff', '#ffffff',
    ],
  },
  lagoon: {
    label: 'ラグーン',
    colors: ['#14eac3', '#3daaff', '#8265ff', '#ffe999'],
  },
} satisfies Record<string, { label: string, colors: string[] }>
