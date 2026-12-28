// Le même hasard à chaque essai : mêmes animaux, même décor, mêmes échanges.
{ let g = 777; Math.random = () => (g = g * 16807 % 2147483647) / 2147483647; }
