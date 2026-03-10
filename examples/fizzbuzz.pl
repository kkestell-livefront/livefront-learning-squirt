fn fizzbuzz(n: int) -> int {
  i = 1;
  while (i < n + 1) {
    div3 = (i / 3) * 3 == i;
    div5 = (i / 5) * 5 == i;
    if (div3) {
      if (div5) {
        print 0;
      } else {
        print 3;
      }
    } else {
      if (div5) {
        print 5;
      } else {
        print i;
      }
    }
    i = i + 1;
  }
  return 0;
}

fizzbuzz(20);
