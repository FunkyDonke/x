        tailwind.config = {
            darkMode: 'class',
            theme: {
                extend: {
                    fontFamily: {
                        sans: ['Hind Siliguri', 'sans-serif'],
                    },
                    animation: {
                        'flip-in': 'flipIn 0.6s ease-in-out',
                    },
                    keyframes: {
                        flipIn: {
                            '0%': { transform: 'rotateY(90deg)', opacity: '0' },
                            '100%': { transform: 'rotateY(0deg)', opacity: '1' },
                        }
                    }
                }
            }
        }
