export const illusionData = [
  {
    id: 'spinning_dancer',
    title: 'The Spinning Dancer',
    instruction: 'Look at this silhouette of a dancing figure. Focus on the direction of rotation.',
    question: 'Which direction do you see the dancer spinning?',
    image: '/images/spinning-dancer.gif',
    options: [
      {
        id: 'A',
        text: 'Clockwise (right to left)',
        brain_type: 'right' as const
      },
      {
        id: 'B', 
        text: 'Counterclockwise (left to right)',
        brain_type: 'left' as const
      }
    ]
  },
  {
    id: 'duck_rabbit',
    title: 'Duck or Rabbit?',
    instruction: 'This classic optical illusion can be seen as two different animals.',
    question: 'What do you see?',
    image: '/images/duck-rabbit.png',
    options: [
      {
        id: 'A',
        text: 'Duck',
        brain_type: 'left' as const
      },
      {
        id: 'B',
        text: 'Rabbit', 
        brain_type: 'right' as const
      },
      {
        id: 'C',
        text: 'Both',
        brain_type: 'right' as const
      },
      {
        id: 'D',
        text: 'None of these',
        brain_type: 'left' as const
      }
    ]
  },
  {
    id: 'face_vase',
    title: 'Faces or Vase?',
    instruction: 'This image contains two possible interpretations. What catches your eye first?',
    question: 'What do you see initially in this image?',
    image: '/images/face-vase.png',
    options: [
      {
        id: 'A',
        text: 'Two faces looking at each other',
        brain_type: 'right' as const
      },
      {
        id: 'B',
        text: 'A vase or goblet in the center',
        brain_type: 'left' as const
      }
    ]
  },
  {
    id: 'old_young_woman',
    title: 'Old Woman or Young Lady?',
    instruction: 'This famous illusion shows two different women depending on how you look at it.',
    question: 'Which woman do you see first?',
    image: '/images/old-young-woman.png',
    options: [
      {
        id: 'A',
        text: 'An old woman looking down',
        brain_type: 'left' as const
      },
      {
        id: 'B',
        text: 'A young woman looking away',
        brain_type: 'right' as const
      }
    ]
  },
  {
    id: 'cube_orientation',
    title: 'Necker Cube',
    instruction: 'This wireframe cube can be perceived in two different orientations.',
    question: 'Which way does the cube appear to be oriented?',
    image: '/images/necker-cube.png',
    options: [
      {
        id: 'A',
        text: 'Front face is bottom-left',
        brain_type: 'left' as const
      },
      {
        id: 'B',
        text: 'Front face is top-right',
        brain_type: 'right' as const
      }
    ]
  }
];

// Placeholder images data - in a real app, these would be actual image files
export const placeholderImages = {
  'spinning_dancer': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4gIDxjaXJjbGUgY3g9IjEwMCIgY3k9IjEwMCIgcj0iNTAiIGZpbGw9ImJsYWNrIi8+ICA8dGV4dCB4PSIxMDAiIHk9IjEwNSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZmlsbD0id2hpdGUiIGZvbnQtc2l6ZT0iMTQiPkRhbmNlcjwvdGV4dD48L3N2Zz4=',
  'duck_rabbit': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjE1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4gIDxyZWN0IHg9IjUwIiB5PSI1MCIgd2lkdGg9IjEwMCIgaGVpZ2h0PSI1MCIgZmlsbD0iYmxhY2siLz4gIDx0ZXh0IHg9IjEwMCIgeT0iODAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZpbGw9IndoaXRlIiBmb250LXNpemU9IjEyIj5EdWNrL1JhYmJpdDwvdGV4dD48L3N2Zz4=',
  'face_vase': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4gIDxwYXRoIGQ9Ik01MCA1MEw4MCA1MEw4MCA5MEw1MCA5MFoiIGZpbGw9ImJsYWNrIi8+ICA8cGF0aCBkPSJNMTIwIDUwTDE1MCA1MEwxNTAgOTBMMTIwIDkwWiIgZmlsbD0iYmxhY2siLz4gIDx0ZXh0IHg9IjEwMCIgeT0iMTMwIiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmb250LXNpemU9IjEyIj5GYWNlcy9WYXNlPC90ZXh0Pjwvc3ZnPg==',
  'old_young_woman': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjI1MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4gIDxlbGxpcHNlIGN4PSIxMDAiIGN5PSIxMDAiIHJ4PSI2MCIgcnk9IjgwIiBmaWxsPSJibGFjayIvPiAgPHRleHQgeD0iMTAwIiB5PSIyMDAiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGZvbnQtc2l6ZT0iMTIiPk9sZC9Zb3VuZyBXb21hbjwvdGV4dD48L3N2Zz4=',
  'necker_cube': 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjIwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4gIDxyZWN0IHg9IjUwIiB5PSI1MCIgd2lkdGg9IjEwMCIgaGVpZ2h0PSIxMDAiIGZpbGw9Im5vbmUiIHN0cm9rZT0iYmxhY2siIHN0cm9rZS13aWR0aD0iMiIvPiAgPHJlY3QgeD0iNzAiIHk9IjMwIiB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0ibm9uZSIgc3Ryb2tlPSJibGFjayIgc3Ryb2tlLXdpZHRoPSIyIi8+ICA8bGluZSB4MT0iNTAiIHkxPSI1MCIgeDI9IjcwIiB5Mj0iMzAiIHN0cm9rZT0iYmxhY2siIHN0cm9rZS13aWR0aD0iMiIvPiAgPGxpbmUgeDE9IjE1MCIgeTE9IjUwIiB4Mj0iMTcwIiB5Mj0iMzAiIHN0cm9rZT0iYmxhY2siIHN0cm9rZS13aWR0aD0iMiIvPiAgPGxpbmUgeDE9IjUwIiB5MT0iMTUwIiB4Mj0iNzAiIHkyPSIxMzAiIHN0cm9rZT0iYmxhY2siIHN0cm9rZS13aWR0aD0iMiIvPiAgPGxpbmUgeDE9IjE1MCIgeTE9IjE1MCIgeDI9IjE3MCIgeTI9IjEzMCIgc3Ryb2tlPSJibGFjayIgc3Ryb2tlLXdpZHRoPSIyIi8+ICA8dGV4dCB4PSIxMDAiIHk9IjE4NSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZm9udC1zaXplPSIxMiI+TmVja2VyIEN1YmU8L3RleHQ+PC9zdmc+'
};

// Update illusion data to use placeholder images
export const updatedIllusionData = illusionData.map(illusion => ({
  ...illusion,
  image: placeholderImages[illusion.id as keyof typeof placeholderImages] || '/images/placeholder.png'
}));