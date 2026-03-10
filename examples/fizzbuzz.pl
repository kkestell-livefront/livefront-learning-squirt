// FizzBuzz from 1 to 20
// No strings, so we use codes: 0 = FizzBuzz, 3 = Fizz, 5 = Buzz
i = 1;
while (i < 21) {
  if ((i / 15) * 15 == i) {
    print 0;
  } else {
    if ((i / 3) * 3 == i) {
      print 3;
    } else {
      if ((i / 5) * 5 == i) {
        print 5;
      } else {
        print i;
      }
    }
  }
  i = i + 1;
}
